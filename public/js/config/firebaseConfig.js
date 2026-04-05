// Firebase Configuration (Global Scope)
const firebaseConfig = {
    apiKey: "AIzaSyA_j8p0UUTtD6ExnfNGFOQzn-TZiDccsTY",
    authDomain: "crr-38ff7.firebaseapp.com",
    projectId: "crr-38ff7",
    storageBucket: "crr-38ff7.firebasestorage.app",
    messagingSenderId: "452160146874",
    appId: "1:452160146874:web:bb445a22793342f37fe183",
    measurementId: "G-5GBWQN1H09"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

console.log('Firebase initialized (Compat/Global mode)');
