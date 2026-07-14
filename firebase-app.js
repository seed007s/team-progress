import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, onSnapshot,
  collection, getDocs, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {
  getAuth, signInAnonymously, signInWithEmailAndPassword,
  onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { firebaseConfig, APP } from "./firebase-config.js";

const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);

export {
  APP, doc, getDoc, setDoc, updateDoc, onSnapshot,
  collection, getDocs, writeBatch, serverTimestamp,
  signInAnonymously, signInWithEmailAndPassword,
  onAuthStateChanged, signOut
};

export const projectRef = () =>
  doc(db, "projects", APP.projectDocumentId);

export const teamsRef = (classId) =>
  collection(db, "projects", APP.projectDocumentId, "classes", classId, "teams");

export const teamRef = (classId, teamId) =>
  doc(db, "projects", APP.projectDocumentId, "classes", classId, "teams", teamId);
