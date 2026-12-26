import { disablePush } from "../Hooks/browserPush";
import { useState, useEffect, useRef } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import auth from "../Firebase/firebase.config";
import { api } from "../Hooks/useAxiosSecure";

import { AuthContext } from "../context/AuthContext";

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [dbUser, setDbUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [authError, setAuthError] = useState("");

  const pendingProfile = useRef(null);
  const loadProfile = current => {
    if (pendingProfile.current?.user !== current) {
      pendingProfile.current = { user: current, request: api.post("/users", {}) };
    }
    return pendingProfile.current.request;
  };

  const saveUserToDb = async ({ displayName, photoURL, address, bio, specialty }) => {
    // Registration can complete before the sign-in observer has finished.
    await loadProfile(auth.currentUser);
    const { data } = await api.patch("/users/profile", { displayName, photoURL, address, bio, specialty });
    setDbUser(data.user);
    return data.user;
  };

  const createUser = (email, password) => {
    setAuthError("");
    setLoading(true);

    return createUserWithEmailAndPassword(auth, email, password).catch(error => {
      setLoading(false);
      throw error;
    });
  };

  const signIn = (email, password) => {
    setAuthError("");
    setLoading(true);

    return signInWithEmailAndPassword(auth, email, password).catch(error => {
      setLoading(false);
      throw error;
    });
  };

  const signInWithGoogle = () => {
    setAuthError("");
    setLoading(true);
    const provider = new GoogleAuthProvider();

    return signInWithPopup(auth, provider).catch(error => {
      setLoading(false);
      throw error;
    });
  };

  const logOut = async () => {
    try { await disablePush(); } catch { /* Sign-out must work offline. */ }
    await signOut(auth);
  };
  const updateUserProfile = (displayName, photoURL) =>
    updateProfile(auth.currentUser, { displayName, photoURL });

  useEffect(() => {
    localStorage.removeItem("access-token");
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async current => {
      setUser(null);
      setDbUser(null);
      if (!current) {
        pendingProfile.current = null;
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { data } = await loadProfile(current);
        if (!active || auth.currentUser !== current) return;
        setDbUser(data);
        setUser(current);
        setAuthError("");
      } catch (error) {
        if (!active || auth.currentUser !== current) return;
        setAuthError(error.response?.status === 403
          ? "Account access denied. Contact support."
          : "Could not verify your account. Please sign in again.");
        await signOut(auth);
      } finally {
        if (active && auth.currentUser === current) setLoading(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const authInfo = {
    user,
    dbUser,
    loading,
    createUser,
    signIn,
    signInWithGoogle,
    logOut,
    updateUserProfile,
    saveUserToDb,
  };

  return (
    <AuthContext.Provider value={authInfo}>{authError && <p role="alert" className="bg-red-50 text-red-800 p-3 text-center">{authError}</p>}
      {children}</AuthContext.Provider>
  );
};

export default AuthProvider;
