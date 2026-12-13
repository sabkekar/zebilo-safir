import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type {
  CourierOrder,
  CourierSession,
  DeliverySlotConfig,
  QueuedDeliverySubmission,
  RejectedQueueNotice,
} from './types/courier';
import {
  getTehranTodayYmd,
  isFutureDeliveryDate,
  sortMissions,
} from './lib/courierLogic';
import {
  CourierApiError,
  deliverOrder,
  departOrder,
  fetchCourierOrders,
  fetchPublicConfig,
} from './lib/courierApi';
import {
  clearAllLocalCourierData,
  loadActiveMissionsCache,
  loadCourierSession,
  loadOfflineQueue,
  loadRejectedNotices,
  loadTodayDeliveredCount,
  removeMissionFromCache,
  saveActiveMissionsCache,
  saveCourierSession,
  saveRejectedNotices,
  saveTodayDeliveredCount,
} from './lib/secureStorage';
import {
  enqueueDeliverySubmission,
  flushOfflineDeliveryQueue,
} from './lib/offlineQueue';
import { LoginScreen } from './components/LoginScreen';
import { MissionsView } from './components/MissionsView';
import { MissionDetailView } from './components/MissionDetailView';
import { DeliveryCodeView } from './components/DeliveryCodeView';
import { DeliverySuccessView } from './components/DeliverySuccessView';
import { HistoryView } from './components/HistoryView';
import { ProfileView } from './components/ProfileView';
import { BottomNav, type MainTab } from './components/BottomNav';

const APP_VERSION = '1.0.0';

type ScreenMode =
  | { type: 'tab'; tab: MainTab }
  | { type: 'detail'; orderId: number }
  | { type: 'code'; orderId: number }
  | { type: 'success'; completedOrderNumber: string };

export default function App() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<CourierSession | null>(null);
  const [screen, setScreen] = useState<ScreenMode>({ type: 'tab', tab: 'missions' });

  const [slotsConfig, setSlotsConfig] = useState<DeliverySlotConfig[]>([]);
  const [orders, setOrders] = useState<CourierOrder[]>([]);
  const [todayDeliveredCount, setTodayDeliveredCount] = useState<number>(0);
  const [serverDateTehran, setServerDateTehran] = useState<string>(() => getTehranTodayYmd());

  const [loadingMissions, setLoadingMissions] = useState(false);
  const [refreshingMissions, setRefreshingMissions] = useState(false);
  const [missionsError, setMissionsError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const [departLoading, setDepartLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [deliverSubmitting, setDeliverSubmitting] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  const [offlineQueue, setOfflineQueue] = useState<QueuedDeliverySubmission[]>([]);
  const [rejectedNotices, setRejectedNotices] = useState<RejectedQueueNotice[]>([]);

  const refreshingRef = useRef(false);

  const handleUnauthorized = useCallback(async () => {
    await clearAllLocalCourierData();
    setSession(null);
    setOrders([]);
    setOfflineQueue([]);
    setRejectedNotices([]);
    setTodayDeliveredCount(0);
    setScreen({ type: 'tab', tab: 'missions' });
  }, []);

  // Load public delivery slots config for accurate sorting (startHour)
  useEffect(() => {
    let active = true;
    fetchPublicConfig()
      .then((cfg) => {
        if (active && Array.isArray(cfg?.delivery?.slots)) {
          setSlotsConfig(cfg.delivery.slots);
        }
      })
      .catch(() => {
        // Fallback slot heuristics in sortMissions remain active
      });
    return () => {
      active = false;
    };
  }, []);

  // Bootstrap secure session & local cached state on startup
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [savedSession, cached, queue, rejected] = await Promise.all([
          loadCourierSession(),
          loadActiveMissionsCache(),
          loadOfflineQueue(),
          loadRejectedNotices(),
        ]);
        if (cancelled) return;

        setOfflineQueue(queue);
        setRejectedNotices(rejected);

        if (savedSession) {
          setSession(savedSession);
          const tehranToday = cached?.serverDateTehran || getTehranTodayYmd();
          setServerDateTehran(tehranToday);
          if (cached?.orders) {
            setOrders(cached.orders);
          }
          const cachedCount = await loadTodayDeliveredCount(tehranToday);
          if (!cancelled) setTodayDeliveredCount(cachedCount);
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const syncMissionsAndQueue = useCallback(
    async (activeSession: CourierSession, options: { background?: boolean } = {}) => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      if (options.background) {
        setRefreshingMissions(true);
      } else {
        setLoadingMissions(true);
      }
      setMissionsError(null);

      try {
        // 1) Flush any offline-queued delivery confirmations first
        const flushResult = await flushOfflineDeliveryQueue(activeSession.token);
        setOfflineQueue(flushResult.remaining);
        if (flushResult.unauthorized) {
          await handleUnauthorized();
          return;
        }
        if (flushResult.rejected.length > 0) {
          const allRejected = await loadRejectedNotices();
          setRejectedNotices(allRejected);
        }

        // 2) Fetch active missions
        const activeRes = await fetchCourierOrders(activeSession.token, {
          status: 'active',
        });

        const tehranDate = activeRes.serverDateTehran || getTehranTodayYmd();
        setServerDateTehran(tehranDate);

        const activeOrders = Array.isArray(activeRes.orders) ? activeRes.orders : [];
        setOrders(activeOrders);
        await saveActiveMissionsCache(activeOrders, tehranDate);
        setIsOffline(false);

        // 3) Fetch today's delivered count (always pass date for delivered per Spec §4-2)
        try {
          const deliveredRes = await fetchCourierOrders(activeSession.token, {
            status: 'delivered',
            date: tehranDate,
          });
          const count = Array.isArray(deliveredRes.orders)
            ? deliveredRes.orders.length
            : 0;
          setTodayDeliveredCount(count);
          await saveTodayDeliveredCount(tehranDate, count);
        } catch (delivErr) {
          if (delivErr instanceof CourierApiError && delivErr.isUnauthorized) {
            await handleUnauthorized();
            return;
          }
        }
      } catch (err) {
        if (err instanceof CourierApiError) {
          if (err.isUnauthorized) {
            await handleUnauthorized();
            return;
          }
          if (err.isNetworkError) {
            setIsOffline(true);
          }
          setMissionsError(err.message);
        } else {
          setMissionsError('خطا در دریافت فهرست مأموریت‌ها.');
        }
      } finally {
        refreshingRef.current = false;
        setLoadingMissions(false);
        setRefreshingMissions(false);
      }
    },
    [handleUnauthorized]
  );

  // Initial sync when session becomes available
  useEffect(() => {
    if (!session) return;
    void syncMissionsAndQueue(session, { background: orders.length > 0 });
  }, [session?.token]);

  // 60-second auto-refresh when app is open & visible + network online/offline sync
  useEffect(() => {
    if (!session) return;

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncMissionsAndQueue(session, { background: true });
      }
    }, 60_000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncMissionsAndQueue(session, { background: true });
      }
    };

    const onOnline = () => {
      setIsOffline(false);
      void syncMissionsAndQueue(session, { background: true });
    };

    const onOffline = () => {
      setIsOffline(true);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [session, syncMissionsAndQueue]);

  const sortedOrders = sortMissions(orders, slotsConfig);

  const handleLoginSuccess = async (newSession: CourierSession) => {
    await saveCourierSession(newSession);
    setSession(newSession);
    setScreen({ type: 'tab', tab: 'missions' });
  };

  const handleLogout = async () => {
    await handleUnauthorized();
  };

  const handleDepart = async (order: CourierOrder) => {
    if (!session || departLoading) return;
    if (isFutureDeliveryDate(order, serverDateTehran)) {
      setDetailError('زمان تحویل این سفارش هنوز نرسیده است و امروز قابل ارسال نیست.');
      return;
    }
    setDepartLoading(true);
    setDetailError(null);
    try {
      const res = await departOrder(session.token, order.orderId);
      if (res.ok && res.order) {
        setOrders((prev) => {
          const next = prev.map((o) =>
            o.orderId === order.orderId ? res.order! : o
          );
          void saveActiveMissionsCache(next, serverDateTehran);
          return next;
        });
      }
    } catch (err) {
      if (err instanceof CourierApiError) {
        if (err.isUnauthorized) {
          await handleUnauthorized();
          return;
        }
        if (err.isNetworkError) setIsOffline(true);
        setDetailError(err.message);
      } else {
        setDetailError('ثبت حرکت ناموفق بود. لطفاً دوباره تلاش کنید.');
      }
    } finally {
      setDepartLoading(false);
    }
  };

  const handleSubmitDeliveryCode = async (order: CourierOrder, code: string) => {
    if (!session || deliverSubmitting) return;
    if (isFutureDeliveryDate(order, serverDateTehran)) {
      setCodeError('زمان تحویل این سفارش هنوز نرسیده است و امروز قابل تحویل نیست.');
      return;
    }
    setDeliverSubmitting(true);
    setCodeError(null);

    try {
      const res = await deliverOrder(session.token, order.orderId, code);
      if (res.ok) {
        await removeMissionFromCache(order.orderId);
        const remainingOrders = orders.filter((o) => o.orderId !== order.orderId);
        setOrders(remainingOrders);
        setTodayDeliveredCount((prev) => {
          const nextCount = prev + 1;
          void saveTodayDeliveredCount(serverDateTehran, nextCount);
          return nextCount;
        });
        setScreen({
          type: 'success',
          completedOrderNumber: order.orderNumber,
        });
      } else {
        setCodeError(res.message || 'ثبت تحویل ناموفق بود.');
      }
    } catch (err) {
      if (err instanceof CourierApiError) {
        if (err.isUnauthorized) {
          await handleUnauthorized();
          return;
        }
        if (err.isNetworkError) {
          // Weak internet: store safely in offline queue and mark as pending sync (never fake success!)
          setIsOffline(true);
          const nextQueue = await enqueueDeliverySubmission({
            orderId: order.orderId,
            orderNumber: order.orderNumber,
            deliveryCode: code,
          });
          setOfflineQueue(nextQueue);
          setScreen({ type: 'tab', tab: 'missions' });
          return;
        }
        setCodeError(err.message);
      } else {
        setCodeError('خطا در ثبت تحویل. لطفاً دوباره تلاش کنید.');
      }
    } finally {
      setDeliverSubmitting(false);
    }
  };

  const handleDismissRejectedNotice = async (orderId: number) => {
    const next = rejectedNotices.filter((n) => n.orderId !== orderId);
    setRejectedNotices(next);
    await saveRejectedNotices(next);
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#0F7B33] flex flex-col items-center justify-center text-white gap-3">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="text-sm font-bold">در حال بارگذاری سفیر زبیلو...</span>
      </div>
    );
  }

  if (!session) {
    return <LoginScreen onLoginSuccess={(s) => void handleLoginSuccess(s)} />;
  }

  const activeOrder =
    screen.type === 'detail' || screen.type === 'code'
      ? sortedOrders.find((o) => o.orderId === screen.orderId) ?? null
      : null;

  if (screen.type === 'success') {
    const nextOrder =
      sortedOrders.find((o) => !isFutureDeliveryDate(o, serverDateTehran)) ?? null;
    return (
      <DeliverySuccessView
        completedOrderNumber={screen.completedOrderNumber}
        nextOrder={nextOrder}
        onGoToNextOrder={(order) => {
          setDetailError(null);
          setScreen({ type: 'detail', orderId: order.orderId });
        }}
        onBackToList={() => {
          setScreen({ type: 'tab', tab: 'missions' });
        }}
      />
    );
  }

  if (screen.type === 'code' && activeOrder) {
    return (
      <DeliveryCodeView
        order={activeOrder}
        submitting={deliverSubmitting}
        errorMessage={codeError}
        onBack={() => {
          setCodeError(null);
          setScreen({ type: 'detail', orderId: activeOrder.orderId });
        }}
        onClearError={() => setCodeError(null)}
        onSubmitCode={(code) => handleSubmitDeliveryCode(activeOrder, code)}
      />
    );
  }

  if (screen.type === 'detail' && activeOrder) {
    const isPendingSync = offlineQueue.some(
      (q) => q.orderId === activeOrder.orderId
    );
    return (
      <MissionDetailView
        order={activeOrder}
        serverDateTehran={serverDateTehran}
        isPendingSync={isPendingSync}
        departLoading={departLoading}
        actionError={detailError}
        onBack={() => {
          setDetailError(null);
          setScreen({ type: 'tab', tab: 'missions' });
        }}
        onDepart={(order) => void handleDepart(order)}
        onOpenDeliveryCode={(order) => {
          if (isFutureDeliveryDate(order, serverDateTehran)) {
            setDetailError('زمان تحویل این سفارش هنوز نرسیده است و امروز قابل تحویل نیست.');
            return;
          }
          setCodeError(null);
          setScreen({ type: 'code', orderId: order.orderId });
        }}
      />
    );
  }

  const activeTab: MainTab = screen.type === 'tab' ? screen.tab : 'missions';

  return (
    <>
      {activeTab === 'missions' && (
        <MissionsView
          courier={session.courier}
          orders={sortedOrders}
          todayDeliveredCount={todayDeliveredCount}
          serverDateTehran={serverDateTehran}
          loading={loadingMissions}
          refreshing={refreshingMissions}
          isOffline={isOffline}
          errorMessage={missionsError}
          offlineQueue={offlineQueue}
          rejectedNotices={rejectedNotices}
          onRefresh={() => syncMissionsAndQueue(session, { background: true })}
          onSelectOrder={(order) => {
            setDetailError(null);
            setScreen({ type: 'detail', orderId: order.orderId });
          }}
          onDismissRejectedNotice={(id) => void handleDismissRejectedNotice(id)}
        />
      )}

      {activeTab === 'history' && (
        <HistoryView
          token={session.token}
          initialDateTehran={serverDateTehran}
          onUnauthorized={() => void handleUnauthorized()}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileView
          courier={session.courier}
          pendingQueueCount={offlineQueue.length}
          appVersion={APP_VERSION}
          onLogout={handleLogout}
        />
      )}

      <BottomNav
        activeTab={activeTab}
        onChangeTab={(tab) => setScreen({ type: 'tab', tab })}
      />
    </>
  );
}
