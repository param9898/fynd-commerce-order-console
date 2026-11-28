import axios, { AxiosError } from 'axios';
import type {
  OrderCreateRequest,
  OrderResponse,
  OrderStatus,
  Product,
  TransitionAction,
  ErrorResponse,
} from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

export function extractErrorMessage(err: unknown): string {
  if (err instanceof AxiosError && err.response?.data) {
    const data = err.response.data as ErrorResponse;
    return data.message || data.code || 'Request failed';
  }
  if (err instanceof Error) return err.message;
  return 'Unknown error';
}

export async function fetchProducts(): Promise<Product[]> {
  const { data } = await api.get<Product[]>('/products');
  return data;
}

export async function createOrder(request: OrderCreateRequest): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>('/orders', request);
  return data;
}

export async function listOrders(
  search?: string,
  status?: OrderStatus
): Promise<OrderResponse[]> {
  const params: Record<string, string> = {};
  if (search) params.search = search;
  if (status) params.status = status;
  const { data } = await api.get<OrderResponse[]>('/orders', { params });
  return data;
}

export async function getOrder(id: number): Promise<OrderResponse> {
  const { data } = await api.get<OrderResponse>(`/orders/${id}`);
  return data;
}

export async function transitionOrder(
  id: number,
  action: TransitionAction
): Promise<OrderResponse> {
  const { data } = await api.post<OrderResponse>(`/orders/${id}/transition`, { action });
  return data;
}
