import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../store/authSlice';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { Bell, UserPlus, Wallet, Plane, X, ArrowRight } from 'lucide-react';
import api from '../services/api';

const defaultBaseUrl =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? 'https://api.yatramandi.com'
    : 'http://localhost:5000';

const SOCKET_URL = import.meta.env.VITE_API_URL || defaultBaseUrl;

export interface ActivityEvent {
  message: string;
  type: 'USER' | 'BOOKING' | 'WALLET';
  timestamp: Date | string;
}

// Module-level singleton socket & shared state so TopNavbar + AdminDashboard never open duplicate connections/toasts
let sharedSocket: Socket | null = null;
let sharedSocketToken: string | null = null;
let sharedUnreadCount = 0;
let sharedActivities: ActivityEvent[] = [];
const stateListeners = new Set<() => void>();
const recentToastKeys = new Map<string, number>();

const notifySubscribers = () => {
  stateListeners.forEach((fn) => fn());
};

const isDuplicateToast = (key: string) => {
  const now = Date.now();
  const last = recentToastKeys.get(key);
  if (last && now - last < 4000) return true;
  recentToastKeys.set(key, now);
  if (recentToastKeys.size > 50) {
    const firstKey = recentToastKeys.keys().next().value;
    if (firstKey) recentToastKeys.delete(firstKey);
  }
  return false;
};

const showExecutiveToast = (
  toastId: string,
  title: string,
  subtitle: string,
  accent: 'blue' | 'emerald' | 'amber',
  onOpen: () => void
) => {
  const accentStyles = {
    blue: {
      bar: 'bg-blue-600',
      iconBg: 'bg-blue-50 text-blue-600 border-blue-100',
      cta: 'text-blue-600',
    },
    emerald: {
      bar: 'bg-emerald-600',
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      cta: 'text-emerald-600',
    },
    amber: {
      bar: 'bg-amber-500',
      iconBg: 'bg-amber-50 text-amber-600 border-amber-100',
      cta: 'text-amber-600',
    },
  }[accent];

  const IconComp =
    accent === 'emerald' ? Wallet : accent === 'amber' ? Plane : UserPlus;

  toast.custom(
    (t) => (
      <div
        className={`${
          t.visible ? 'animate-enter' : 'animate-leave'
        } max-w-sm w-full bg-white/95 backdrop-blur-md shadow-2xl rounded-2xl pointer-events-auto flex items-stretch border border-slate-200/90 overflow-hidden transition-all hover:shadow-xl cursor-pointer`}
        onClick={() => {
          toast.dismiss(t.id);
          onOpen();
        }}
      >
        <div className={`w-1.5 shrink-0 ${accentStyles.bar}`} />
        <div className="flex-1 p-3.5 flex items-start gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${accentStyles.iconBg}`}>
            {title.toLowerCase().includes('notification') ? <Bell size={17} /> : <IconComp size={17} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-bold text-slate-900 truncate">{title}</p>
              <span className="text-[10px] font-semibold text-slate-400 shrink-0">Just now</span>
            </div>
            <p className="text-xs text-slate-600 font-medium line-clamp-2 mt-0.5 leading-snug">
              {subtitle}
            </p>
            <div className={`inline-flex items-center gap-1 text-[11px] font-bold mt-1.5 ${accentStyles.cta}`}>
              View details <ArrowRight size={11} />
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toast.dismiss(t.id);
            }}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    ),
    { id: toastId, duration: 5500, position: 'top-right' }
  );
};

export const useAdminSocket = () => {
  const [, setTick] = useState(0);
  const currentUser = useSelector(selectCurrentUser);
  const navigate = useNavigate();

  const isAdminUser = Boolean(
    currentUser?.roles?.includes('SUPER_ADMIN') || currentUser?.roles?.includes('SUB_ADMIN')
  );

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    stateListeners.add(listener);
    return () => {
      stateListeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (!isAdminUser) return;
    api
      .get('/api/admin/notifications')
      .then((res) => {
        sharedUnreadCount = res.data.unreadCount || 0;
        notifySubscribers();
      })
      .catch((err) => console.error(err));
  }, [isAdminUser]);

  useEffect(() => {
    if (!isAdminUser) {
      if (sharedSocket) {
        sharedSocket.disconnect();
        sharedSocket = null;
        sharedSocketToken = null;
      }
      return;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    if (!sharedSocket || sharedSocketToken !== token) {
      if (sharedSocket) sharedSocket.disconnect();
      sharedSocketToken = token;

      const sock = io(SOCKET_URL, {
        withCredentials: true,
        auth: { token },
      });

      sock.on('connect', () => {
        sock.emit('join_admin_room', { token });
      });

      sock.on('activity', (data: ActivityEvent) => {
        sharedActivities = [data, ...sharedActivities].slice(0, 50);
        notifySubscribers();

        // User registration toasts are handled by new_admin_notification (avoid double toast)
        if (data.type === 'USER' && data.message?.toLowerCase().includes('registered')) {
          return;
        }

        const key = `act-${data.type}-${data.message}`;
        if (isDuplicateToast(key)) return;

        const accent = data.type === 'WALLET' ? 'emerald' : data.type === 'BOOKING' ? 'amber' : 'blue';
        const title =
          data.type === 'WALLET' ? 'Wallet Activity' : data.type === 'BOOKING' ? 'Booking Update' : 'User Activity';
        showExecutiveToast(key, title, data.message, accent, () => {
          if (data.type === 'USER') navigate('/admin/users');
          else if (data.type === 'BOOKING') navigate('/admin/bookings');
        });
      });

      sock.on('new_admin_notification', (notification: any) => {
        sharedUnreadCount += 1;
        notifySubscribers();

        window.dispatchEvent(new CustomEvent('new_notification_received', { detail: notification }));

        const key = `notif-${notification._id || `${notification.title}-${notification.message}`}`;
        if (isDuplicateToast(key)) return;

        showExecutiveToast(
          key,
          notification.title || 'New Alert',
          notification.message || '',
          'blue',
          () => {
            if (notification.link) navigate(notification.link);
          }
        );
      });

      sock.on('ticket_created', (ticket: any) => {
        window.dispatchEvent(new CustomEvent('ticket_created', { detail: ticket }));
      });

      sock.on('ticket_updated', (ticket: any) => {
        window.dispatchEvent(new CustomEvent('ticket_updated', { detail: ticket }));
      });

      sharedSocket = sock;
    }

    const handleNotificationsRead = (e: any) => {
      const detail = e?.detail;
      if (detail?.all) {
        sharedUnreadCount = 0;
        notifySubscribers();
      } else if (detail?.id) {
        sharedUnreadCount = Math.max(0, sharedUnreadCount - 1);
        notifySubscribers();
      } else if (detail?.refresh) {
        api
          .get('/api/admin/notifications')
          .then((res) => {
            sharedUnreadCount = res.data.unreadCount || 0;
            notifySubscribers();
          })
          .catch(() => {});
      }
    };

    window.addEventListener('admin_notifications_read', handleNotificationsRead);
    return () => {
      window.removeEventListener('admin_notifications_read', handleNotificationsRead);
    };
  }, [isAdminUser, navigate]);

  const setUnreadCount = (updater: number | ((prev: number) => number)) => {
    sharedUnreadCount = typeof updater === 'function' ? updater(sharedUnreadCount) : updater;
    notifySubscribers();
  };

  return {
    socket: sharedSocket,
    activities: sharedActivities,
    unreadCount: sharedUnreadCount,
    setUnreadCount,
  };
};
