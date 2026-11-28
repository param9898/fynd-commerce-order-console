export type OrderStatus = 'PLACED' | 'PACKED' | 'SHIPPED' | 'CANCELLED';

export type TransitionAction = 'PACK' | 'SHIP' | 'CANCEL';

export interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
}

export interface OrderItemRequest {
  productId: number;
  quantity: number;
}

export interface OrderCreateRequest {
  items: OrderItemRequest[];
}

export interface OrderItemResponse {
  productId: number;
  productName: string;
  quantity: number;
  priceAtOrder: number;
  lineTotal: number;
}

export interface OrderResponse {
  id: number;
  reference: string;
  status: OrderStatus;
  totalAmount: number;
  createdAt: string;
  items: OrderItemResponse[];
}

export interface ErrorResponse {
  timestamp: string;
  status: number;
  code: string;
  message: string;
  details?: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}
