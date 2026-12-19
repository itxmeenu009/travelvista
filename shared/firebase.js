import { initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { collection, getFirestore } from "firebase/firestore";

export function createPublisher(site, env) {
  function required(key) {
    const value = env[key]?.trim();
    if (!value)
      throw new Error("Missing " + key + " in " + site + "/.env.local");
    return value;
  }
  const app = initializeApp(
    {
      apiKey: required("VITE_FIREBASE_API_KEY"),
      authDomain: required("VITE_FIREBASE_AUTH_DOMAIN"),
      projectId: required("VITE_FIREBASE_PROJECT_ID"),
      appId: required("VITE_FIREBASE_APP_ID"),
    },
    site,
  );
  const auth = getAuth(app);
  const google = new GoogleAuthProvider();
  google.setCustomParameters({ prompt: "select_account" });
  const db = getFirestore(app);
  return {
    auth,
    db,
    articles: collection(db, "sites", site, "articles"),
    signup: (email, password) =>
      createUserWithEmailAndPassword(auth, email, password),
    login: (email, password) =>
      signInWithEmailAndPassword(auth, email, password),
    loginWithGoogle: () => signInWithPopup(auth, google),
    resetPassword: (email) => sendPasswordResetEmail(auth, email),
    logout: () => signOut(auth),
  };
}
