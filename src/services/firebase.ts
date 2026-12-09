import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCkey6VpIFn6PRiAKKj_6MaZQzwfO8XYLw",
  authDomain: "school-3bc04.firebaseapp.com",
  projectId: "school-3bc04",
  storageBucket: "school-3bc04.firebasestorage.app",
  messagingSenderId: "914161248392",
  appId: "1:914161248392:web:2e789ae47c70ba5960d73d",
  measurementId: "G-9XLE8SHLD1",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
