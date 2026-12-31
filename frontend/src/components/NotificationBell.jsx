import { useState, useEffect, useRef, useId } from "react";
import { createPortal } from "react-dom";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  FiBell,
  FiBellOff,
  FiX,
  FiCheck,
  FiCheckCircle,
  FiXCircle,
  FiPackage,
  FiTruck,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiAlertCircle,
} from "react-icons/fi";

import api from "../services/api";

// ==========================================
// NOTIFICATION ICONS
// ==========================================

function getNotificationStyle(kind) {
  if (kind === "prescription_approved") {
    return {
      icon: FiCheckCircle,
      color: "bg-emerald-500/10 text-emerald-300",
    };
  }

  if (kind === "prescription_rejected") {
    return {
      icon: FiXCircle,
      color: "bg-red-500/10 text-red-300",
    };
  }

  if (
    kind === "order_shipped" ||
    kind === "order_out_for_delivery"
  ) {
    return {
      icon: FiTruck,
      color: "bg-sky-500/10 text-sky-300",
    };
  }

  if (String(kind || "").startsWith("order_")) {
    return {
      icon: FiPackage,
      color: "bg-teal-400/10 text-teal-300",
    };
  }

  return {
    icon: FiBell,
    color: "bg-purple-500/10 text-purple-300",
  };
}

// ==========================================
// NOTIFICATION BELL
// ==========================================

function NotificationBell() {
  const reduceMotion = useReducedMotion();

  const dropdownId = useId();

  const buttonRef = useRef(null);
  const dropdownRef = useRef(null);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(null);

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [position, setPosition] = useState({
    top: 80,
    right: 16,
    width: 384,
    maxHeight: 500,
  });

  // ==========================================
  // FETCH NOTIFICATIONS
  // ==========================================

  useEffect(() => {
    let active = true;
    let busy = false;

    const controller = new AbortController();

    if (saving) return;

    const fetchNotifications = async (initial = false) => {
      if (busy) return;

      busy = true;

      if (initial && open) {
        setLoading(true);
      }

      try {
        const response = await api.get(
          open
            ? `notifications/?page=${page}`
            : "notifications/unread-count/",
          {
            signal: controller.signal,
          }
        );

        if (!active) return;

        setUnreadCount(response.data.unread_count);

        if (open) {
          setNotifications(response.data.results || []);
          setHasNext(Boolean(response.data.next));
        }

        setError("");

      } catch {

        if (active) {
          setError("Unable to load notifications.");
        }

      } finally {

        busy = false;

        if (active) {
          setLoading(false);
        }

      }
    };

    fetchNotifications(true);

    // Refresh notifications every 30 seconds.

    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000);

    return () => {
      active = false;

      controller.abort();

      clearInterval(interval);
    };

  }, [open, page, refreshKey, saving]);

  // ==========================================
  // RESPONSIVE DROPDOWN POSITION
  // ==========================================

  const updatePosition = () => {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();

    const width = Math.min(
      400,
      window.innerWidth - 24
    );

    const left = Math.max(
      12,
      Math.min(
        rect.right - width,
        window.innerWidth - width - 12
      )
    );

    const top = Math.max(
      12,
      Math.min(
        rect.bottom + 12,
        window.innerHeight - 320
      )
    );

    setPosition({
      top,
      right: window.innerWidth - left - width,
      width,
      maxHeight: Math.min(
        560,
        window.innerHeight - top - 12
      ),
    });
  };

  useEffect(() => {
    if (!open) return;

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);

      window.removeEventListener(
        "scroll",
        updatePosition,
        true
      );
    };

  }, [open]);

  // ==========================================
  // CLOSE WHEN CLICKING OUTSIDE
  // ==========================================

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (
        !buttonRef.current?.contains(event.target) &&
        !dropdownRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };

  }, [open]);

  // ==========================================
  // REFRESH
  // ==========================================

  const refresh = () => {
    setActionError("");

    setRefreshKey(
      (previous) => previous + 1
    );
  };

  // ==========================================
  // MARK ONE NOTIFICATION AS READ
  // ==========================================

  const markAsRead = async (id) => {
    if (saving) return;

    try {
      setSaving(true);
      setActionError("");

      await api.post(
        `notifications/${id}/mark-read/`
      );

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id
            ? { ...item, is_read: true }
            : item
        )
      );

      setUnreadCount((previous) =>
        previous === null
          ? null
          : Math.max(0, previous - 1)
      );

      refresh();

    } catch {

      setActionError(
        "Unable to mark notification as read."
      );

    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // MARK ALL AS READ
  // ==========================================

  const markAllAsRead = async () => {
    if (saving || !unreadCount) return;

    try {
      setSaving(true);
      setActionError("");

      await api.post(
        "notifications/mark-all-read/"
      );

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      setUnreadCount(0);

      refresh();

    } catch {

      setActionError(
        "Unable to mark notifications as read."
      );

    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // CLOSE DROPDOWN
  // ==========================================

  const closeDropdown = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="relative">

      {/* ================================== */}
      {/* NOTIFICATION BUTTON */}
      {/* ================================== */}

      <motion.button
        ref={buttonRef}
        type="button"
        onClick={() => {
          if (!open) {
            updatePosition();
            setPage(1);
            setActionError("");
            setLoading(true);
          }

          setOpen((previous) => !previous);
        }}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-expanded={open}
        aria-controls={open ? dropdownId : undefined}
        whileHover={
          reduceMotion ? {} : { y: -2 }
        }
        whileTap={
          reduceMotion ? {} : { scale: 0.96 }
        }
        className={`relative flex items-center justify-center gap-2 rounded-xl border px-4 py-3 font-semibold transition-colors ${
          open
            ? "border-teal-400 bg-teal-400 text-teal-950"
            : "border-teal-700 bg-teal-900/40 text-teal-100 hover:bg-teal-800/60"
        }`}
      >

        {/* Animated Bell */}

        <motion.span
          animate={
            unreadCount > 0 && !reduceMotion
              ? { rotate: [0, -12, 12, -12, 0] }
              : { rotate: 0 }
          }
          transition={{
            duration: 0.6,
            repeat:
              unreadCount > 0 && !reduceMotion
                ? Infinity
                : 0,
            repeatDelay: 12,
          }}
        >

          <FiBell size={21} />

        </motion.span>

        <span className="hidden sm:inline">
          Notifications
        </span>

        {/* UNREAD COUNT */}

        <AnimatePresence>

          {unreadCount > 0 && (

            <motion.span
              key={unreadCount}
              initial={
                reduceMotion
                  ? false
                  : { scale: 0 }
              }
              animate={{ scale: 1 }}
              exit={{ opacity: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      type: "spring",
                      stiffness: 400,
                      damping: 20,
                    }
              }
              className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-[#062e30] bg-red-500 px-1 text-xs font-bold text-white shadow-lg shadow-red-500/30"
            >

              {unreadCount > 99
                ? "99+"
                : unreadCount}

            </motion.span>

          )}

        </AnimatePresence>

      </motion.button>

      {/* ================================== */}
      {/* NOTIFICATION DROPDOWN */}
      {/* ================================== */}

      {createPortal(

        <AnimatePresence>

          {open && (

            <motion.section
              ref={dropdownRef}
              id={dropdownId}
              role="region"
              aria-label="Notification panel"
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      y: -12,
                      scale: 0.97,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      y: -8,
                      scale: 0.98,
                    }
              }
              transition={{
                duration: reduceMotion ? 0 : 0.2,
              }}
              style={{
                position: "fixed",
                ...position,
                zIndex: 9999,
              }}
              className="flex flex-col overflow-hidden rounded-2xl border border-teal-700 bg-[#0b3036] text-teal-50 shadow-2xl shadow-black/40"
            >

              {/* ================================== */}
              {/* DROPDOWN HEADER */}
              {/* ================================== */}

              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-teal-800 bg-[#0d3c40] p-5">

                <div className="flex items-center gap-3">

                  <div className="rounded-xl bg-teal-400/10 p-3 text-teal-300">

                    <FiBell size={22} />

                  </div>

                  <div>

                    <h2 className="text-lg font-bold">
                      Notifications
                    </h2>

                    <p className="mt-1 text-xs text-teal-200/60">

                      {unreadCount === null
                        ? "Unread count unavailable"
                        : unreadCount > 0
                        ? `${unreadCount} unread notifications`
                        : "You're all caught up"}

                    </p>

                  </div>

                </div>

                <button
                  type="button"
                  onClick={closeDropdown}
                  aria-label="Close notifications"
                  className="rounded-lg p-2 text-teal-200/60 transition-colors hover:bg-red-500/10 hover:text-red-300"
                >

                  <FiX size={21} />

                </button>

              </div>

              {/* ================================== */}
              {/* ACTIONS */}
              {/* ================================== */}

              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-teal-800/50 px-5 py-3">

                <button
                  type="button"
                  onClick={markAllAsRead}
                  disabled={
                    saving ||
                    loading ||
                    !unreadCount
                  }
                  className="flex items-center gap-2 text-xs font-semibold text-teal-300 hover:text-teal-100 disabled:cursor-not-allowed disabled:opacity-40"
                >

                  <FiCheck size={16} />

                  Mark all as read

                </button>

                <button
                  type="button"
                  onClick={refresh}
                  disabled={loading || saving}
                  className="flex items-center gap-2 text-xs text-teal-300 hover:text-white disabled:opacity-40"
                >

                  <FiRefreshCw
                    className={
                      loading
                        ? "motion-safe:animate-spin"
                        : ""
                    }
                  />

                  Refresh

                </button>

              </div>

              {/* ================================== */}
              {/* NOTIFICATION LIST */}
              {/* ================================== */}

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">

                {/* ERROR */}

                {(error || actionError) && (

                  <div
                    role="alert"
                    className="m-4 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300"
                  >

                    <FiAlertCircle className="mt-0.5 shrink-0" />

                    {error || actionError}

                  </div>

                )}

                {/* LOADING */}

                {loading ? (

                  <div className="p-10 text-center">

                    <div className="mx-auto mb-4 h-8 w-8 rounded-full border-4 border-teal-800 border-t-teal-400 motion-safe:animate-spin" />

                    <p className="text-sm text-teal-200/60">
                      Loading notifications...
                    </p>

                  </div>

                ) : notifications.length === 0 &&
                  !error ? (

                  /* EMPTY STATE */

                  <div className="p-10 text-center">

                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-teal-400/10">

                      <FiBellOff className="text-3xl text-teal-400/80" />

                    </div>

                    <h3 className="font-semibold text-teal-100">
                      No Notifications Yet
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-teal-200/50">
                      Order and prescription updates
                      will appear here.
                    </p>

                  </div>

                ) : (

                  /* NOTIFICATION ITEMS */

                  notifications.map((item, index) => {

                    const notificationStyle =
                      getNotificationStyle(item.kind);

                    const Icon =
                      notificationStyle.icon;

                    return (

                      <motion.article
                        key={item.id}
                        initial={
                          reduceMotion
                            ? false
                            : { opacity: 0, x: 8 }
                        }
                        animate={{
                          opacity: 1,
                          x: 0,
                        }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.2,
                          delay: reduceMotion
                            ? 0
                            : Math.min(index * 0.04, 0.2),
                        }}
                        className={`relative border-b border-teal-800/40 px-5 py-4 transition-colors ${
                          item.is_read
                            ? "bg-transparent hover:bg-teal-900/20"
                            : "bg-teal-400/[0.07] hover:bg-teal-400/10"
                        }`}
                      >

                        {/* Unread Indicator */}

                        {!item.is_read && (

                          <span
                            aria-label="Unread notification"
                            className="absolute bottom-0 left-0 top-0 w-0.5 bg-teal-400"
                          />

                        )}

                        <div className="flex items-start gap-3">

                          {/* ICON */}

                          <div
                            className={`shrink-0 rounded-xl p-3 ${notificationStyle.color}`}
                          >

                            <Icon size={21} />

                          </div>

                          {/* CONTENT */}

                          <div className="min-w-0 flex-1">

                            <div className="flex items-start justify-between gap-2">

                              <h3 className="break-words text-sm font-semibold text-teal-50">

                                {item.title}

                              </h3>

                              {!item.is_read && (

                                <span
                                  aria-hidden="true"
                                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-400 shadow-sm shadow-teal-400/40"
                                />

                              )}

                            </div>

                            <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-teal-200/70">

                              {item.message}

                            </p>

                            {/* DATE */}

                            <p className="mt-3 text-[11px] text-teal-200/50">

                              {new Date(
                                item.created_at
                              ).toLocaleString("en-IN")}

                            </p>

                            {/* MARK AS READ */}

                            {!item.is_read && (

                              <button
                                type="button"
                                onClick={() =>
                                  markAsRead(item.id)
                                }
                                disabled={saving || loading}
                                className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-teal-300 hover:text-white disabled:opacity-40"
                              >

                                <FiCheck size={14} />

                                Mark as read

                              </button>

                            )}

                          </div>

                        </div>

                      </motion.article>

                    );
                  })

                )}

              </div>

              {/* ================================== */}
              {/* PAGINATION */}
              {/* ================================== */}

              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-teal-800 bg-[#09292e] p-4">

                <button
                  type="button"
                  disabled={
                    page === 1 ||
                    loading ||
                    saving
                  }
                  onClick={() => {
                    setLoading(true);

                    setPage(
                      (previous) => previous - 1
                    );
                  }}
                  className="flex items-center gap-1 rounded-lg border border-teal-800 px-3 py-2 text-xs text-teal-200 hover:bg-teal-800/40 disabled:cursor-not-allowed disabled:opacity-30"
                >

                  <FiChevronLeft />

                  Previous

                </button>

                <span className="text-xs text-teal-200/60">

                  Page{" "}

                  <span className="font-semibold text-teal-300">
                    {page}
                  </span>

                </span>

                <button
                  type="button"
                  disabled={
                    !hasNext ||
                    loading ||
                    saving
                  }
                  onClick={() => {
                    setLoading(true);

                    setPage(
                      (previous) => previous + 1
                    );
                  }}
                  className="flex items-center gap-1 rounded-lg border border-teal-800 px-3 py-2 text-xs text-teal-200 hover:bg-teal-800/40 disabled:cursor-not-allowed disabled:opacity-30"
                >

                  Next

                  <FiChevronRight />

                </button>

              </div>

            </motion.section>

          )}

        </AnimatePresence>,

        document.body
      )}

    </div>
  );
}

export default NotificationBell;