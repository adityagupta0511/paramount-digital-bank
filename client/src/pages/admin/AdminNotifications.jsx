import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  RefreshCw,
  Filter,
  Info,
  ShieldAlert,
  CircleCheck,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const PAGE_LIMIT = 20;

const TYPE_CONFIG = {
  info: {
    label: "Information",
    icon: Info,
    className: "bg-amber-50 text-amber-700",
  },
  success: {
    label: "Success",
    icon: CircleCheck,
    className: "bg-emerald-50 text-emerald-700",
  },
  warning: {
    label: "Warning",
    icon: AlertTriangle,
    className: "bg-amber-50 text-amber-700",
  },
  security: {
    label: "Security",
    icon: ShieldAlert,
    className: "bg-red-50 text-red-700",
  },
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const AdminNotifications = () => {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
    unreadCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");

  const fetchNotifications = useCallback(
    async (page = 1, selectedFilter = filter) => {
      try {
        setLoading(true);
        setError("");

        const params = { page, limit: PAGE_LIMIT };
        if (selectedFilter === "unread") params.unread = true;

        const response = await api.get("/notifications", { params });
        const data = response.data?.data;

        const list = Array.isArray(data)
          ? data
          : data?.items || data?.notifications || data?.results || [];

        const pagination = response.data?.meta || data?.meta || {};

        setNotifications(list);
        setMeta({
          page: pagination.page || page,
          limit: pagination.limit || PAGE_LIMIT,
          total: pagination.total ?? list.length,
          totalPages: pagination.totalPages || 1,
          unreadCount: pagination.unreadCount ?? 0,
        });
      } catch (err) {
        console.error("Failed to load notifications:", err);
        setError(
          err.response?.data?.message ||
            "Unable to load notifications. Please try again.",
        );
        setNotifications([]);
      } finally {
        setLoading(false);
      }
    },
    [filter],
  );

  useEffect(() => {
    fetchNotifications(1, filter);
  }, [filter, fetchNotifications]);

  const handleMarkRead = async (notificationId) => {
    try {
      setActionLoading(notificationId);
      setError("");
      await api.patch(`/notifications/${notificationId}/read`);
      await fetchNotifications(meta.page, filter);
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
      setError(
        err.response?.data?.message || "Could not mark notification as read.",
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleMarkAllRead = async () => {
    if (meta.unreadCount === 0) return;

    try {
      setActionLoading("all");
      setError("");
      await api.patch("/notifications/read-all");
      await fetchNotifications(1, filter);
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
      setError(
        err.response?.data?.message ||
          "Could not mark all notifications as read.",
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleOpenLink = async (notification) => {
    if (!notification.isRead) {
      await handleMarkRead(notification._id);
    }

    if (notification.link) {
      if (notification.link.startsWith("/")) {
        navigate(notification.link);
      } else {
        window.open(notification.link, "_blank", "noopener,noreferrer");
      }
    }
  };

  const startRecord =
    meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const endRecord = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <BellRing size={25} className="text-amber-600" />
            <h1 className="text-2xl font-bold text-slate-900">
              Notifications
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            View and manage notifications sent to your administrator account.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fetchNotifications(meta.page, filter)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={loading || actionLoading === "all" || meta.unreadCount === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {actionLoading === "all" ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <CheckCheck size={16} />
            )}
            Mark All as Read
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Notifications</p>
            <Bell size={20} className="text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {meta.total.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Unread Notifications</p>
            <BellRing size={20} className="text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {meta.unreadCount.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Read Notifications</p>
            <CheckCheck size={20} className="text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {Math.max(meta.total - meta.unreadCount, 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-slate-800">Notification Inbox</h2>
            <p className="mt-1 text-xs text-slate-500">
              Only notifications belonging to the signed-in administrator are shown.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Filter size={16} className="text-slate-400" />
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-amber-500"
              aria-label="Filter notifications"
            >
              <option value="all">All Notifications</option>
              <option value="unread">Unread Only</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="m-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
            <RefreshCw size={20} className="animate-spin text-amber-600" />
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <Bell size={42} className="text-slate-300" />
            <h3 className="mt-3 font-semibold text-slate-700">
              No Notifications Found
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {filter === "unread"
                ? "You have no unread notifications."
                : "Notifications sent to your administrator account will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {notifications.map((notification) => {
                const config =
                  TYPE_CONFIG[notification.type] || TYPE_CONFIG.info;
                const TypeIcon = config.icon;
                const busy = actionLoading === notification._id;

                return (
                  <article
                    key={notification._id}
                    className={`flex gap-3 px-5 py-4 transition hover:bg-slate-50 sm:gap-4 ${
                      notification.isRead ? "bg-white" : "bg-amber-50/40"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${config.className}`}
                    >
                      <TypeIcon size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-800">
                          {notification.title}
                        </h3>
                        {!notification.isRead && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                            Unread
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${config.className}`}
                        >
                          {config.label}
                        </span>
                      </div>

                      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                        {notification.message}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                        <span>{formatDate(notification.createdAt)}</span>

                        {notification.link && (
                          <button
                            type="button"
                            onClick={() => handleOpenLink(notification)}
                            className="inline-flex items-center gap-1 font-medium text-amber-700 hover:text-amber-800"
                          >
                            Open link <ExternalLink size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    {!notification.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(notification._id)}
                        disabled={busy || actionLoading === "all"}
                        title="Mark as read"
                        aria-label={`Mark ${notification.title} as read`}
                        className="self-start rounded-lg p-2 text-slate-400 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
                      >
                        {busy ? (
                          <RefreshCw size={17} className="animate-spin" />
                        ) : (
                          <Check size={18} />
                        )}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing {startRecord}–{endRecord} of {meta.total}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    fetchNotifications(Math.max(1, meta.page - 1), filter)
                  }
                  disabled={meta.page <= 1 || loading}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} /> Previous
                </button>

                <span className="px-2 text-sm font-semibold text-slate-700">
                  {meta.page} / {meta.totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    fetchNotifications(
                      Math.min(meta.totalPages, meta.page + 1),
                      filter,
                    )
                  }
                  disabled={meta.page >= meta.totalPages || loading}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default AdminNotifications;
