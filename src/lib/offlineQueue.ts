import type { QueuedDeliverySubmission, RejectedQueueNotice } from '../types/courier';
import { CourierApiError, deliverOrder } from './courierApi';
import {
  loadOfflineQueue,
  loadRejectedNotices,
  removeMissionFromCache,
  saveOfflineQueue,
  saveRejectedNotices,
} from './secureStorage';

export async function enqueueDeliverySubmission(
  submission: Omit<QueuedDeliverySubmission, 'queuedAt'>
): Promise<QueuedDeliverySubmission[]> {
  const queue = await loadOfflineQueue();
  const filtered = queue.filter((item) => item.orderId !== submission.orderId);
  const next: QueuedDeliverySubmission[] = [
    ...filtered,
    {
      ...submission,
      queuedAt: new Date().toISOString(),
    },
  ];
  await saveOfflineQueue(next);
  return next;
}

export interface QueueFlushResult {
  remaining: QueuedDeliverySubmission[];
  syncedOrderIds: number[];
  rejected: RejectedQueueNotice[];
  unauthorized: boolean;
}

export async function flushOfflineDeliveryQueue(token: string): Promise<QueueFlushResult> {
  const queue = await loadOfflineQueue();
  if (queue.length === 0) {
    return {
      remaining: [],
      syncedOrderIds: [],
      rejected: [],
      unauthorized: false,
    };
  }

  const remaining: QueuedDeliverySubmission[] = [];
  const syncedOrderIds: number[] = [];
  const newlyRejected: RejectedQueueNotice[] = [];
  let unauthorized = false;

  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    if (unauthorized) {
      remaining.push(item);
      continue;
    }

    try {
      const res = await deliverOrder(token, item.orderId, item.deliveryCode, item.notes);
      if (res.ok) {
        syncedOrderIds.push(item.orderId);
        await removeMissionFromCache(item.orderId);
      } else {
        newlyRejected.push({
          orderId: item.orderId,
          orderNumber: item.orderNumber,
          message: res.message || 'ثبت تحویل توسط سرور رد شد.',
          rejectedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      if (err instanceof CourierApiError) {
        if (err.isUnauthorized) {
          unauthorized = true;
          remaining.push(item);
        } else if (err.isNetworkError) {
          remaining.push(item);
        } else {
          // Server explicitly rejected (e.g., 422 wrong code, 409 invalid state, 429 rate limit)
          newlyRejected.push({
            orderId: item.orderId,
            orderNumber: item.orderNumber,
            message: err.message,
            rejectedAt: new Date().toISOString(),
          });
        }
      } else {
        remaining.push(item);
      }
    }
  }

  await saveOfflineQueue(remaining);

  if (newlyRejected.length > 0) {
    const prevRejected = await loadRejectedNotices();
    const merged = [
      ...newlyRejected,
      ...prevRejected.filter(
        (prev) => !newlyRejected.some((n) => n.orderId === prev.orderId)
      ),
    ];
    await saveRejectedNotices(merged);
  }

  return {
    remaining,
    syncedOrderIds,
    rejected: newlyRejected,
    unauthorized,
  };
}
