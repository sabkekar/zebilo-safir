export type MissionStatus = 'assigned' | 'on_the_way' | 'delivered' | 'cancelled';

export type ShippingMethod = 'standard' | 'express' | 'cold_chain' | string;

export interface CourierProfile {
  id: number;
  name: string;
  username: string;
  phone: string;
}

export interface MissionAddress {
  city: string;
  addressLine: string;
  postalCode: string;
  lat: number | null;
  lng: number | null;
  mapUrl: string;
  neshanUrl: string;
}

export interface MissionItem {
  productId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  image: string;
}

export interface CourierOrder {
  missionId: number;
  orderId: number;
  orderNumber: string;
  missionStatus: MissionStatus;
  orderStatus: string;
  deliveryDate: string;
  deliveryDateJalali: string;
  deliveryDateLabel: string;
  deliveryWindow: string;
  slotId: string;
  shippingMethod: ShippingMethod;
  customerName: string;
  customerPhone: string;
  customerNote: string;
  address: MissionAddress;
  paymentMethod: string;
  paymentMethodTitle: string;
  isCod: boolean;
  orderTotal: number;
  amountToCollect: number;
  collectedAmount: number;
  paymentCollectedMethod: string;
  startedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  items: MissionItem[];
}

export interface CourierLoginResponse {
  ok: boolean;
  token?: string;
  courier?: CourierProfile;
  message?: string;
}

export interface CourierOrdersResponse {
  ok: boolean;
  serverDateTehran: string;
  serverDateJalali: string;
  orders: CourierOrder[];
  message?: string;
}

export interface CourierActionResponse {
  ok: boolean;
  message?: string;
  alreadyDelivered?: boolean;
  order?: CourierOrder;
}

export interface DeliverySlotConfig {
  id: string;
  dayLabel?: string;
  timeLabel?: string;
  startHour: number;
  endHour?: number;
  isExpress?: boolean;
  isSameDay?: boolean;
}

export interface PublicStoreConfig {
  delivery?: {
    slots?: DeliverySlotConfig[];
  };
}

export interface QueuedDeliverySubmission {
  orderId: number;
  orderNumber: string;
  deliveryCode: string;
  notes?: string;
  queuedAt: string;
}

export interface RejectedQueueNotice {
  orderId: number;
  orderNumber: string;
  message: string;
  rejectedAt: string;
}

export interface CourierSession {
  token: string;
  courier: CourierProfile;
}
