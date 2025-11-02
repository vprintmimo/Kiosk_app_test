const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountKey.json');

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'visionprinttt-1fb8a'
});

const db = admin.firestore();

async function initializeFirestore() {
  console.log('🔥 Initializing Firestore collections...\n');

  try {
    // 1. Create Kiosk Document
    console.log('📍 Creating kiosk document...');
    const kioskRef = db.collection('kiosks').doc('KIOSK_001');
    await kioskRef.set({
      id: 'KIOSK_001',
      name: 'Library Kiosk 1',
      location: 'Main Library',
      printerStatus: 'ready',
      printerModel: 'Brother HL-L5210DN',
      isActive: true,
      lastMaintenance: admin.firestore.FieldValue.serverTimestamp(),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      enabledAt: admin.firestore.FieldValue.serverTimestamp(),
      advertisements: [],
      statistics: {
        totalPrintJobs: 0,
        successfulPrints: 0,
        failedPrints: 0,
        totalRevenue: 0,
        averagePrintTime: 0,
        uptime: 0,
        paperJams: 0,
        maintenanceCount: 0
      }
    });
    console.log('✅ Kiosk document created: KIOSK_001\n');

    // 2. Create Test Print Job (Optional)
    console.log('🖨️  Creating test print job...');
    const printJobRef = db.collection('printJobs').doc();
    await printJobRef.set({
      token: '123456',
      qrCode: 'TEST-QR-001',
      documentUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      documentName: 'test-document.pdf',
      status: 'pending',
      printSettings: {
        copies: 1,
        color: false,
        duplex: false,
        paperSize: 'A4',
        orientation: 'portrait'
      },
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      userId: 'test-user',
      paymentStatus: 'completed',
      amount: 5.00
    });
    console.log('✅ Test print job created (token: 123456)\n');

    // 3. Create Settings Document (Optional)
    console.log('⚙️  Creating settings document...');
    const settingsRef = db.collection('settings').doc('general');
    await settingsRef.set({
      appName: 'VPrint Kiosk',
      version: '1.0.0',
      maintenanceMode: false,
      supportEmail: 'support@visionprinttt.com',
      defaultPrintSettings: {
        copies: 1,
        color: false,
        duplex: false,
        paperSize: 'A4'
      },
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log('✅ Settings document created\n');

    console.log('🎉 Firestore initialization complete!\n');
    console.log('Next steps:');
    console.log('1. Create admin user in Firebase Console (Authentication)');
    console.log('2. Email: kiosk1.visionprinttt@gmail.com');
    console.log('3. Add admin document with their UID');
    console.log('4. npm run dev to test');

  } catch (error) {
    console.error('❌ Error initializing Firestore:', error);
  } finally {
    process.exit(0);
  }
}

// Run initialization
initializeFirestore();
