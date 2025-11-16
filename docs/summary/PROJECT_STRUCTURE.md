# Project Structure - VPrint Kiosk

Complete overview of the project structure and architecture.

## Directory Structure

```
printing-kiosk-lockdown/
├── app/                          # Next.js App Router
│   ├── layout.tsx               # Root layout with Toaster
│   ├── page.tsx                 # Main kiosk page
│   └── globals.css              # Global styles
│
├── components/                   # React Components
│   ├── MainKiosk.tsx            # Main kiosk interface
│   ├── Header.tsx               # Header with printer status
│   ├── TokenInput.tsx           # 6-digit token input
│   ├── QRScanner.tsx            # QR code scanner
│   ├── PrintingStatus.tsx       # Print job status display
│   ├── AdvertisementCarousel.tsx # Ad carousel
│   ├── ErrorMessage.tsx         # Error notifications
│   ├── AdminPanel.tsx           # Admin configuration panel
│   ├── SecretButton.tsx         # Hidden admin access button
│   └── IdleScreen.tsx           # Screensaver/idle mode
│
├── lib/                          # Core Libraries
│   ├── firebase.ts              # Firebase initialization
│   ├── types.ts                 # TypeScript type definitions
│   ├── store.ts                 # Zustand state management
│   ├── utils.ts                 # Utility functions
│   ├── printService.ts          # Print job operations
│   └── kioskService.ts          # Kiosk management
│
├── public/                       # Static assets
│   └── robots.txt               # SEO configuration
│
├── docs/                         # Documentation (this is conceptual)
│   ├── README.md                # Main documentation
│   ├── FIREBASE_SETUP.md        # Firebase configuration guide
│   ├── KIOSK_SETUP_GUIDE.md     # Hardware setup guide
│   ├── DEPLOYMENT.md            # Deployment instructions
│   └── PROJECT_STRUCTURE.md     # This file
│
├── .env.example                  # Environment variables template
├── .env.local                    # Local environment (gitignored)
├── .gitignore                    # Git ignore rules
├── .eslintrc.json               # ESLint configuration
├── package.json                  # Dependencies
├── tsconfig.json                 # TypeScript configuration
├── next.config.js                # Next.js configuration
├── tailwind.config.js            # Tailwind CSS configuration
└── postcss.config.js             # PostCSS configuration
```

## Component Architecture

### Component Hierarchy

```
App (page.tsx)
├── IdleScreen (conditional)
└── MainKiosk
    ├── Header
    │   └── PrinterStatus
    ├── AdvertisementCarousel
    ├── TokenInput (or QRScanner)
    │   └── NumberPad
    ├── PrintingStatus (conditional)
    │   └── JobDetails
    ├── ErrorMessage (conditional)
    ├── SecretButton
    └── AdminPanel (conditional)
        ├── LoginForm
        └── AdminControls
```

## Data Flow

```
User Input → Component → Store (Zustand) → Service → Firebase
                ↓                              ↓
            UI Update ←────────────────── Response
```

### Example: Print Job Flow

1. **User enters token** → `TokenInput.tsx`
2. **Token validated** → `utils.ts::validateToken()`
3. **Fetch job** → `printService.ts::fetchPrintJob()`
4. **Update state** → `store.ts::setCurrentJob()`
5. **Display status** → `PrintingStatus.tsx`
6. **Print document** → `printService.ts::autoPrint()`
7. **Update Firebase** → `printService.ts::updateJobStatus()`
8. **Reset state** → `store.ts::setCurrentJob(null)`

## State Management (Zustand)

### Store Structure

```typescript
{
  // Printer State
  printerStatus: PrinterStatus,
  setPrinterStatus: (status) => void,
  
  // Kiosk Settings
  kioskSettings: KioskSettings | null,
  setKioskSettings: (settings) => void,
  
  // Current Job
  currentJob: PrintJob | null,
  setCurrentJob: (job) => void,
  
  // Admin Panel
  isAdminPanelOpen: boolean,
  setAdminPanelOpen: (open) => void,
  adminSecretTaps: number,
  
  // UI State
  isScanning: boolean,
  error: string | null,
  isIdle: boolean,
  lastActivity: number
}
```

## Firebase Structure

### Collections

#### printJobs
```
printJobs/{jobId}
├── token: string
├── qrCode: string
├── documentUrl: string
├── documentName: string
├── status: string
├── printSettings: object
├── createdAt: timestamp
├── printedAt: timestamp
├── kioskId: string
├── userId: string
├── paymentStatus: string
└── amount: number
```

#### kiosks
```
kiosks/{kioskId}
├── name: string
├── location: string
├── printerStatus: string
├── printerModel: string
├── lastMaintenance: timestamp
├── isActive: boolean
└── advertisements: array
    └── {
        id: string,
        imageUrl: string,
        title: string,
        duration: number,
        isActive: boolean
       }
```

## Styling Architecture

### Tailwind Configuration

```javascript
theme: {
  extend: {
    colors: {
      primary: {...},    // Main brand colors
      accent: {...}      // Accent colors
    },
    animation: {
      'pulse-slow': ...,
      'bounce-slow': ...,
      'fade-in': ...,
      'slide-up': ...
    }
  }
}
```

### CSS Classes

- **Glass Effect**: `.glass-effect`
- **Gradient Text**: `.gradient-text`
- **Shake Animation**: `.animate-shake`

## Key Features Implementation

### 1. Token Input System

**Files:**
- `components/TokenInput.tsx`
- `lib/printService.ts`

**Features:**
- On-screen number pad
- Real-time validation
- Visual feedback
- Touch-friendly buttons

### 2. QR Scanner

**Files:**
- `components/QRScanner.tsx`
- `lib/printService.ts`

**Dependencies:**
- `html5-qrcode`

**Features:**
- Camera access
- Real-time scanning
- Visual scanning indicator
- Error handling

### 3. Admin Panel

**Files:**
- `components/AdminPanel.tsx`
- `components/SecretButton.tsx`
- `lib/kioskService.ts`

**Features:**
- Secret access (5 taps)
- Firebase authentication
- Printer status control
- System management

### 4. Advertisement System

**Files:**
- `components/AdvertisementCarousel.tsx`

**Features:**
- Auto-rotating carousel
- Smooth transitions
- Configurable duration
- Indicators and controls

### 5. Print Management

**Files:**
- `components/PrintingStatus.tsx`
- `lib/printService.ts`

**Features:**
- Status tracking
- Progress indication
- Job details display
- Auto-print functionality

### 6. Idle Mode

**Files:**
- `components/IdleScreen.tsx`
- `app/page.tsx`

**Features:**
- Timeout detection
- Animated screensaver
- Touch to wake
- Activity tracking

## API Services

### PrintService

```typescript
class PrintService {
  fetchPrintJob(identifier: string): Promise<PrintJob>
  updateJobStatus(jobId, status, kioskId): Promise<void>
  printDocument(job: PrintJob): Promise<boolean>
  autoPrint(job: PrintJob): Promise<boolean>
}
```

### KioskService

```typescript
class KioskService {
  getKioskSettings(kioskId: string): Promise<KioskSettings>
  updatePrinterStatus(kioskId, status): Promise<void>
  subscribeToKiosk(kioskId, callback): Unsubscribe
  checkPrinterConnection(kioskId): Promise<PrinterStatus>
  logActivity(kioskId, activity, details): Promise<void>
}
```

## Type Definitions

### Core Types

```typescript
type PrinterStatus = 
  'connected' | 'ready' | 'disconnected' | 
  'maintenance' | 'printing' | 'error';

interface PrintJob {
  id: string;
  token: string;
  qrCode: string;
  documentUrl: string;
  status: JobStatus;
  printSettings: PrintSettings;
  // ... more fields
}

interface KioskSettings {
  id: string;
  name: string;
  printerStatus: PrinterStatus;
  advertisements: Advertisement[];
  // ... more fields
}
```

## Animation System

### Framer Motion Usage

**Variants:**
```typescript
const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 }
};
```

**Page Transitions:**
- Fade in/out
- Slide up/down
- Scale animations

**Micro-interactions:**
- Button hover/tap
- Card hover
- Loading spinners
- Success/error animations

## Error Handling

### Strategy

1. **Validation Errors**
   - Token format
   - QR code format
   - Payment status

2. **Network Errors**
   - Firebase connection
   - Document fetch
   - Status updates

3. **System Errors**
   - Printer issues
   - Camera access
   - Browser compatibility

### Error Display

```typescript
setError(message: string)
→ ErrorMessage component
→ Toast notification
→ Sound feedback
→ Auto-dismiss (5s)
```

## Performance Optimizations

1. **Code Splitting**: Automatic with Next.js
2. **Image Optimization**: Next.js Image component
3. **Lazy Loading**: Dynamic imports for heavy components
4. **Memoization**: React.memo for static components
5. **State Optimization**: Zustand for efficient updates

## Security Measures

1. **Environment Variables**: Sensitive config in .env
2. **Firebase Rules**: Restricted read/write access
3. **Admin Auth**: Firebase Authentication
4. **Secret Access**: Hidden button with tap sequence
5. **Input Validation**: All user inputs validated
6. **HTTPS Only**: Required for camera and Firebase

## Testing Checklist

### Component Testing
- [ ] Token input validation
- [ ] QR scanner functionality
- [ ] Admin panel access
- [ ] Print job processing
- [ ] Advertisement rotation
- [ ] Error handling
- [ ] Idle timeout

### Integration Testing
- [ ] Firebase connection
- [ ] Real-time updates
- [ ] Print workflow
- [ ] Admin operations

### User Acceptance Testing
- [ ] Touch responsiveness
- [ ] Visual feedback
- [ ] Error messages
- [ ] Print output

## Development Workflow

### Local Development
```bash
npm run dev           # Start dev server
npm run build         # Build for production
npm run lint          # Run linter
npm run start         # Start production server
```

### Adding New Features

1. Create component in `components/`
2. Add types to `lib/types.ts`
3. Update store in `lib/store.ts` if needed
4. Add service methods if Firebase interaction needed
5. Update documentation

## Maintenance

### Regular Updates
- Dependencies (monthly)
- Firebase SDK (as needed)
- Security patches (immediate)
- Browser compatibility (quarterly)

### Monitoring
- Error logs
- Performance metrics
- User feedback
- Print job success rate

---

**Document Version:** 1.0  
**Last Updated:** 2024  
**Maintained By:** Development Team

