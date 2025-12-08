import { initializeApp } from "firebase/app";
import { 
    getAuth, 
    signOut, 
    // Diperlukan untuk LoginScreen
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword 
} from "firebase/auth";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

// KONFIGURASI FIREBASE ANDA DI SINI
const firebaseConfig = {
  apiKey: "AIzaSyDm8QjMzwWnLkMFNg4WX-PK5wW94VAfgFE",
  authDomain: "chatappkojiharu.firebaseapp.com",
  projectId: "chatappkojiharu",
  storageBucket: "chatappkojiharu.firebasestorage.app",
  messagingSenderId: "1065175740956",
  appId: "1:1065175740956:web:cabfc2b8d20da9ec0625d9"
};

// Inisialisasi Firebase
const app = initializeApp(firebaseConfig);

// Layanan
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Koleksi
const messagesCollection = collection(db, "messages");

// EKSPOR SEMUA FUNGSI DAN LAYANAN
export {
  auth,
  db,
  storage,
  messagesCollection,
  signOut,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  ref,
  uploadBytes,
  getDownloadURL,
  // EKSPOR FUNGSI AUTENTIKASI TAMBAHAN
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
};