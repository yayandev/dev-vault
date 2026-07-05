import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, testConnection } from './lib/firebase';
import LoginScreen from './components/LoginScreen';
import DashboardScreen from './components/DashboardScreen';
import { ShieldAlert, RefreshCw } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Validate Connection to Firestore on initial boot as required by firebase-integration skill
    testConnection();

    // 2. Set up Firebase Auth state observer
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    }, (error) => {
      console.error("Auth state observation error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-4" id="app-loading-screen">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
        </div>
        <p className="text-sm font-semibold text-slate-500 animate-pulse">Initializing Security Protocols...</p>
      </div>
    );
  }

  return (
    <div id="app-viewport-wrapper">
      {user ? (
        <DashboardScreen user={user} onLogout={() => setUser(null)} />
      ) : (
        <LoginScreen onLoginSuccess={() => {}} />
      )}
    </div>
  );
}
