import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  Check,
  Info,
  ShieldAlert,
  CircleCheck,
  AlertTriangle,
  Clock,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const getNotificationIcon = (type) => {
  switch (type) {
    case "success":
      return <CircleCheck size={21} className="text-emerald-600" />;
    case "warning":
      return <AlertTriangle size={21} className="text-amber-600" />;
    case "security":
      return <ShieldAlert size={21} className="text-red-600" />;
    default:
      return <Info size={21} className="text-amber-600" />;
  }
};

const getNotificationStyle = (type) => {
  switch (type) {
    case "success":
      return "bg-emerald-50";
    case "warning":
      return "bg-amber-50";
    case "security":
      return "bg-red-50";
    default:
      return "bg-amber-50";
  }
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const CustomerNotifications = () => {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/notifications?limit=50&page=1");
      const result = response.data;

      setNotifications(Array.isArray(result?.data) ? result.data : []);
      setUnreadCount(result?.meta?.unreadCount ?? 0);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load notifications. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAsRead = async (notificationId) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification,
        ),
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to mark notification as read.",
      );
    }
  };

  const markAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      setUpdating(true);

      await api.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        })),
      );

      setUnreadCount(0);
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to mark all notifications as read.",
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markAsRead(notification._id);
    }

    if (notification.link) {
      navigate(notification.link);
    }
  };

  const filteredNotifications =
    activeFilter === "unread"
      ? notifications.filter((notification) => !notification.isRead)
      : notifications;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Notifications</h1>
          <p className="mt-1 text-slate-500">
            Stay updated with your banking activities and important alerts.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={loadNotifications}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={18} />
            Refresh
          </button>

          <button
            onClick={markAllAsRead}
            disabled={updating || unreadCount === 0}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 font-medium text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck size={18} />
            Mark All Read
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="rounded-xl bg-amber-50 p-3">
            <Bell size={25} className="text-amber-600" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Total Notifications</p>
            <h2 className="text-2xl font-bold text-slate-800">
              {notifications.length}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="rounded-xl bg-amber-50 p-3">
            <Clock size={25} className="text-amber-600" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Unread Notifications</p>
            <h2 className="text-2xl font-bold text-slate-800">{unreadCount}</h2>
          </div>
        </div>
      </div>

      {/* Notification List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              All Notifications
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your latest banking updates.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setActiveFilter("all")}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeFilter === "all"
                  ? "bg-amber-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All
            </button>

            <button
              onClick={() => setActiveFilter("unread")}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeFilter === "unread"
                  ? "bg-amber-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-100 border-t-amber-600" />
            <p className="mt-4 text-sm text-slate-500">
              Loading notifications...
            </p>
          </div>
        ) : error ? (
          <div className="px-6 py-16 text-center">
            <p className="font-medium text-red-600">{error}</p>
            <button
              onClick={loadNotifications}
              className="mt-4 rounded-lg bg-amber-600 px-5 py-2 text-white hover:bg-amber-700"
            >
              Try Again
            </button>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <div className="rounded-full bg-slate-100 p-5">
              <Bell size={34} className="text-slate-400" />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-slate-700">
              {activeFilter === "unread"
                ? "No Unread Notifications"
                : "No Notifications Yet"}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-slate-500">
              {activeFilter === "unread"
                ? "You are all caught up. There are no unread notifications."
                : "Your banking updates and important alerts will appear here."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredNotifications.map((notification) => (
              <div
                key={notification._id}
                className={`flex flex-col gap-4 p-5 transition hover:bg-slate-50 sm:flex-row sm:items-start ${
                  !notification.isRead ? "bg-amber-50/30" : ""
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${getNotificationStyle(
                    notification.type,
                  )}`}
                >
                  {getNotificationIcon(notification.type)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-800">
                      {notification.title}
                    </h3>

                    {!notification.isRead && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                        New
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {notification.message}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {formatDate(notification.createdAt)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3 sm:pt-1">
                  {!notification.isRead && (
                    <button
                      onClick={() => markAsRead(notification._id)}
                      title="Mark as read"
                      className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-amber-700 transition hover:bg-amber-50"
                    >
                      <Check size={17} />
                      <span>Mark Read</span>
                    </button>
                  )}

                  {notification.link && (
                    <button
                      onClick={() => handleNotificationClick(notification)}
                      title="Open notification"
                      className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-amber-700"
                    >
                      <ArrowRight size={19} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerNotifications;
