export type PrinterStatus = 'connected' | 'ready' | 'disconnected' | 'maintenance' | 'printing' | 'error';

export type PrinterErrorType = 
  | 'not_connected'
  | 'print_failed'
  | 'paper_jam'
  | 'out_of_paper'
  | 'low_paper'
  | 'ink_low'
  | 'ink_empty'
  | 'cover_open'
  | 'tray_missing'
  | 'connection_timeout'
  | 'unknown_error';

export interface PrinterErrorDetails {
  type: PrinterErrorType;
  message: string;
  severity: 'critical' | 'warning' | 'info';
  paperRemaining?: number; // For low_paper errors (e.g., 50 out of 300)
  paperTotal?: number; // Total paper capacity
  timestamp: Date;
  resolved?: boolean;
  resolvedAt?: Date;
}

export interface DocumentFile {
  url: string;
  name: string;
  pages?: number;
  size?: number;
  printed?: boolean; // Track if this document has been printed
  printedAt?: Date; // When it was printed
}

export interface PrintJob {
  id: string;
  token: string; // 6-digit numeric token
  qrCode: string; // QR code data
  documentUrl: string; // Primary document (for backward compatibility)
  documentName: string; // Primary document name (for backward compatibility)
  documents?: DocumentFile[]; // Multiple documents support
  status: 'pending' | 'ready' | 'processing' | 'printing' | 'completed' | 'failed';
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
  userName?: string; // User's display name or name
  paymentStatus: 'pending' | 'completed' | 'failed';
  amount: number;
  error?: string; // Error message when status === 'failed'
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
  category?: 'printer' | 'print_job' | 'system' | 'user' | 'maintenance';
  printerError?: PrinterErrorDetails;
}
