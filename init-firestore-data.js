// Simple script to initialize Firestore collections
// Run with: node init-firestore-data.js

const https = require('https');

const PROJECT_ID = 'visionprinttt-1fb8a';
const API_KEY = 'AIzaSyDL9QsGpgFgnGHxOBU9mqcZDGTGBRG--_I';

// Helper function to create document
function createDocument(collection, docId, data) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ fields: convertToFirestoreFields(data) });
    
    const options = {
      hostname: 'firestore.googleapis.com',
      path: `/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collection}?documentId=${docId}&key=${API_KEY}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': postData.length
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          console.log(`✅ Created ${collection}/${docId}`);
          resolve(JSON.parse(body));
        } else {
          console.error(`❌ Failed to create ${collection}/${docId}:`, body);
          reject(new Error(body));
        }
      });
    });

    req.on('error', (error) => reject(error));
    req.write(postData);
    req.end();
  });
}

// Convert JS object to Firestore field format
function convertToFirestoreFields(obj) {
  const fields = {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) continue;
    
    if (typeof value === 'string') {
      fields[key] = { stringValue: value };
    } else if (typeof value === 'number') {
      fields[key] = { integerValue: value.toString() };
    } else if (typeof value === 'boolean') {
      fields[key] = { booleanValue: value };
    } else if (Array.isArray(value)) {
      fields[key] = { arrayValue: { values: value.map(v => ({ stringValue: String(v) })) } };
    } else if (typeof value === 'object') {
      fields[key] = { mapValue: { fields: convertToFirestoreFields(value) } };
    } else if (value === 'TIMESTAMP') {
      fields[key] = { timestampValue: new Date().toISOString() };
    }
  }
  
  return fields;
}

async function initializeData() {
  console.log('🔥 Initializing Firestore data...\n');

  try {
    // 1. Create Kiosk Document
    console.log('📍 Creating kiosk document...');
    await createDocument('kiosks', 'KIOSK_001', {
      id: 'KIOSK_001',
      name: 'Library Kiosk 1',
      location: 'Main Library',
      printerStatus: 'ready',
      printerModel: 'Brother HL-L5210DN',
      isActive: true,
      lastMaintenance: 'TIMESTAMP',
      createdAt: 'TIMESTAMP',
      enabledAt: 'TIMESTAMP',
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

    // 2. Create Test Print Job
    console.log('\n🖨️  Creating test print job...');
    await createDocument('printJobs', 'TEST_JOB_' + Date.now(), {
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
      createdAt: 'TIMESTAMP',
      userId: 'test-user',
      paymentStatus: 'completed',
      amount: 5.00
    });

    console.log('\n✅ Firestore initialization complete!\n');
    console.log('Next steps:');
    console.log('1. Go to Firebase Console → Authentication');
    console.log('2. Enable Anonymous authentication');
    console.log('3. Enable Email/Password authentication');
    console.log('4. Add user: kiosk1.visionprinttt@gmail.com');
    console.log('5. Create admin document in Firestore (admins/{uid})');
    console.log('6. Run: npm run dev\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run
initializeData();
