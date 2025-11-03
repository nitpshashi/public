
// ✅ Your Firebase configuration (from console)
const firebaseConfig = {
  apiKey: "AIzaSyCiiJBsgxvzXx_ED8rgPC_mB8DWxRutRU4",
  authDomain: "cricfoods-0.firebaseapp.com",
  projectId: "cricfoods-0",
  storageBucket: "cricfoods-0.appspot.com",
  messagingSenderId: "67295119737",
  appId: "1:67295119737:web:a977189ce21b15273772e8",
  measurementId: "G-HZQD776HS8"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
} else {
    firebase.app();
}

// Initialize Firebase services
const db = firebase.firestore();
const storage = firebase.storage();

// Make available globally
window.firebase = firebase;
window.db = db;
window.storage = storage;

console.log("Firebase initialized successfully");