const admin = require('firebase-admin');
const logger = require('../utils/logger');

let db = null;
let auth = null;

const initializeFirebase = () => {
  try {
    // Initialize Firebase Admin SDK
    const serviceAccount = require('../../iiuc-resource-firebase-adminsdk-fbsvc-f7eecd2cbf.json');

    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: process.env.FIREBASE_PROJECT_ID,
      });
      
      logger.info('🔥 Firebase Admin SDK initialized successfully');
    }

    // Initialize Firestore
    db = admin.firestore();
    db.settings({
      timestampsInSnapshots: true,
      ignoreUndefinedProperties: true
    });

    // Initialize Auth
    auth = admin.auth();

    logger.info('🔥 Firebase services initialized');
    
  } catch (error) {
    logger.error('❌ Failed to initialize Firebase:', error);
    throw error;
  }
};

const getDB = () => {
  if (!db) {
    throw new Error('Firebase has not been initialized. Call initializeFirebase() first.');
  }
  return db;
};

const getAuth = () => {
  if (!auth) {
    throw new Error('Firebase has not been initialized. Call initializeFirebase() first.');
  }
  return auth;
};

// Firestore collections
const collections = {
  USERS: 'profiles',
  RESOURCES: 'resources',
  REQUESTS: 'requests',
  NOTIFICATIONS: 'notifications',
  NOTIFY_REQUESTS: 'notify_requests',
  ANALYTICS: 'analytics'
};

// Utility functions for Firestore operations
const firestoreUtils = {
  // Convert Firestore timestamp to JavaScript Date
  timestampToDate: (timestamp) => {
    if (!timestamp) return null;
    return timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  },

  // Convert JavaScript Date to Firestore timestamp
  dateToTimestamp: (date) => {
    if (!date) return null;
    return admin.firestore.Timestamp.fromDate(new Date(date));
  },

  // Add server timestamp
  serverTimestamp: () => admin.firestore.FieldValue.serverTimestamp(),

  // Array union
  arrayUnion: (...elements) => admin.firestore.FieldValue.arrayUnion(...elements),

  // Array remove
  arrayRemove: (...elements) => admin.firestore.FieldValue.arrayRemove(...elements),

  // Increment
  increment: (value) => admin.firestore.FieldValue.increment(value),

  // Batch operations
  batch: () => db.batch(),

  // Transaction
  runTransaction: (updateFunction) => db.runTransaction(updateFunction)
};

module.exports = {
  initializeFirebase,
  getDB,
  getAuth,
  collections,
  firestoreUtils,
  admin
};