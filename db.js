// db.js - The Bridge to the Cloud
require("dotenv").config();
const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, getDoc, collection } = require("firebase/firestore");

// Loaded from environment variables (.env)
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID,
  measurementId: process.env.FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
const db = getFirestore(app);

// Export tools so other files can use them
module.exports = { db, doc, setDoc, getDoc, collection };