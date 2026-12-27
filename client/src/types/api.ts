export interface UserInfo {
  id: string;
  fullName: string;
  email: string;
  role: 'Owner' | 'Admin' | string;
  shopId: string;
  shopName: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresAtUtc: string;
  user: UserInfo;
}

export interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface ShopDetails {
  id: string;
  shopName: string;
  shopEmail: string;
  phoneNumber?: string | null;
  address?: string | null;
  subscriptionPlan: string;
  isActive: boolean;
  createdAt: string;
  subscriptionExpiryDate?: string | null;
}

export interface PagedResult<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalItemCount: number;
  pageCount: number;
}

export interface Customer {
  id: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  address?: string | null;
  currentBalance: number;
}

export interface QrCodeResponse {
  customerId: string;
  customerName: string;
  qrCodeBase64: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  description?: string | null;
  quantityValue: number;
  quantityUnit: string;
}

export interface Festival {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  description?: string | null;
  isActive: boolean;
}

export interface DiscountRule {
  id: number;
  festivalId: number;
  discountPercentage: number;
  minCustomerCreditBalance: number;
  maxCustomerCreditBalance: number;
  minPurchaseAmount: number;
  description?: string | null;
}

export interface Transaction {
  id: number;
  customerId: string;
  customerName: string;
  productId?: number | null;
  productName?: string | null;
  quantity: number;
  quantityUnit: string;
  unitPrice: number;
  totalAmount: number;
  discountPercentage: number;
  discountAmount: number;
  finalAmount: number;
  isCreditTransaction: boolean;
  purchaseDate: string;
  notes?: string | null;
  festivalId?: number | null;
}

export interface Payment {
  id: string;
  customerId: string;
  customerName: string;
  paymentDate: string;
  amountPaid: number;
  paymentMode: string;
}

export interface Receipt {
  receiptType: 'Sale' | 'Payment' | string;
  shopName: string;
  adminName: string;
  adminEmail: string;
  receiptDate: string;
  customer: Customer;
  transaction?: Transaction | null;
  payment?: Payment | null;
  amountPaidInThisReceipt: number;
  customerNewBalance: number;
}

export interface CustomerDetails {
  customer: Customer;
  products: Product[];
  transactions: PagedResult<Transaction>;
  payments: PagedResult<Payment>;
  activeFestivals: Festival[];
  activeDiscountRules: DiscountRule[];
}

export interface CalculateDiscountResponse {
  originalAmount: number;
  discountPercentage: number;
  discountAmount: number;
  finalAmount: number;
  message?: string | null;
}

export interface DashboardData {
  startDate: string;
  endDate: string;
  totalOutstandingCredit: number;
  totalCustomers: number;
  totalProducts: number;
  totalSalesInPeriod: number;
  totalPaymentsInPeriod: number;
  topCustomersByCredit: Customer[];
  recentTransactionsInPeriod: Transaction[];
  recentPaymentsInPeriod: Payment[];
  customersWithActivityInPeriod: Customer[];
  allCustomersWithCredit: Customer[];
  allTransactionsPaged: PagedResult<Transaction>;
  allPaymentsPaged: PagedResult<Payment>;
}
