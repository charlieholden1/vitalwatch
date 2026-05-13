const admin = require('firebase-admin');

let db;

function initializeFirebase() {
  if (admin.apps.length > 0) return admin.app();

  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
    : require('../../serviceAccountKey.json'); // fallback for local dev

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: process.env.FIREBASE_PROJECT_ID,
  });

  db = admin.firestore();
  db.settings({ ignoreUndefinedProperties: true });

  console.log('✅ Firebase initialized');
  return admin.app();
}

function getDb() {
  if (!db) throw new Error('Firebase not initialized. Call initializeFirebase() first.');
  return db;
}

function getAuth() {
  return admin.auth();
}

module.exports = { initializeFirebase, getDb, getAuth };
