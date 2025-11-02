export type PrinterStatus = 'connected' | 'ready' | 'disconnected' | 'maintenance' | 'printing' | 'error';

export interface PrintJob {
  id: string;
  token: string; // 6-digit numeric token
  qrCode: string; // QR code data
  documentUrl: string;
  documentName: string;
  status: 'pending' | 'processing' | 'printing' | 'completed' | 'failed';
  printSettings: {
    copies: number;
    color: boolean;
    duplex: boolean;
    paperSize: 'A4' | 'A3' | 'Letter';
    orientation: 'portrait' | 'landscape';
  };
  createdAt: Date;
  printedAt?: Date;
  kioskId?: string;
  userId: string;
  paymentStatus: 'pending' | 'completed' | 'failed';
  amount: number;
}

export interface KioskSettings {
  id: string;
  name: string;
  location: string;
  printerStatus: PrinterStatus;
  printerModel: string;
  lastMaintenance: Date;
  isActive: boolean;
  enabledAt?: Date;
  createdAt: Date;
  advertisements: Advertisement[];
  statistics: KioskStatistics;
}

export interface KioskStatistics {
  totalPrintJobs: number;
  successfulPrints: number;
  failedPrints: number;
  totalRevenue: number;
  averagePrintTime: number; // in seconds
  lastPrintJob?: Date;
  uptime: number; // in seconds
  paperJams: number;
  maintenanceCount: number;
}

export interface Advertisement {
  id: string;
  imageUrl?: string;
  videoUrl?: string;
  type: 'image' | 'video';
  title: string;
  duration: number; // in seconds
  link?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt?: Date;
  displayCount?: number;
}

export interface AdminUser {
  uid: string;
  email: string;
  role: 'admin' | 'super-admin';
  lastLogin?: Date;
}

export interface ActivityLog {
  id: string;
  kioskId: string;
  timestamp: Date;
  activity: string;
  type: 'info' | 'warning' | 'error' | 'success';
  details?: any;
  userId?: string;
}
