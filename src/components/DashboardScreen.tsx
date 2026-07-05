import React, { useState, useEffect } from 'react';
import { Credential, CategoryType, CATEGORIES } from '../types';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { 
  Search, Plus, LogOut, Eye, Edit, Trash2, Shield, Folder, 
  Terminal, Database, Cloud, Code, KeyRound, AlertCircle, RefreshCw, Calendar 
} from 'lucide-react';
import CredentialModal from './CredentialModal';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardScreenProps {
  user: any;
  onLogout: () => void;
}

export default function DashboardScreen({ user, onLogout }: DashboardScreenProps) {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal Controls
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'view' | 'add' | 'edit'>('add');
  const [activeCredential, setActiveCredential] = useState<Credential | null>(null);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const path = 'credentials';
    const q = query(
      collection(db, path),
      where('userId', '==', user.uid)
    );

    // Real-time synchronization of developer vault keys
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: Credential[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        items.push({
          id: doc.id,
          title: data.title || '',
          category: data.category || 'Other',
          usernameEnc: data.usernameEnc || '',
          passwordEnc: data.passwordEnc || '',
          hostIpEnc: data.hostIpEnc || '',
          notesEnc: data.notesEnc || '',
          userId: data.userId || '',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt
        });
      });
      
      // Sort client-side by title
      items.sort((a, b) => a.title.localeCompare(b.title));
      setCredentials(items);
      setLoading(false);
    }, (err) => {
      // MANDATORY security/exception tracing requested by firebase-integration skill
      setError('Permission denied or failed to synchronize keys. Verify rules.');
      setLoading(false);
      handleFirestoreError(err, OperationType.GET, path);
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      onLogout();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const handleOpenModal = (mode: 'view' | 'add' | 'edit', cred: Credential | null = null) => {
    setModalMode(mode);
    setActiveCredential(cred);
    setIsModalOpen(true);
  };

  // Get matching Lucide icon for category
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'SSH Key':
        return <Terminal className="h-4 w-4" />;
      case 'API Token':
        return <Code className="h-4 w-4" />;
      case 'Database Password':
        return <Database className="h-4 w-4" />;
      case 'Cloud Provider':
        return <Cloud className="h-4 w-4" />;
      case 'Server Login':
        return <Terminal className="h-4 w-4" />;
      default:
        return <KeyRound className="h-4 w-4" />;
    }
  };

  // Filter and search computation
  const filteredCredentials = credentials.filter((cred) => {
    const matchesSearch = 
      cred.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cred.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || cred.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Category stats calculation
  const stats = {
    total: credentials.length,
    ssh: credentials.filter(c => c.category === 'SSH Key').length,
    api: credentials.filter(c => c.category === 'API Token').length,
    db: credentials.filter(c => c.category === 'Database Password').length,
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col" id="dashboard-root-layout">
      {/* Top Navbar */}
      <nav className="bg-white border-b border-slate-200/80 sticky top-0 z-40 shadow-xs" id="main-navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100/50">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-900 tracking-tight leading-none">Developer Vault</h1>
                <span className="text-[10px] font-mono text-slate-400 mt-1 block uppercase tracking-wider">AES-256 Encrypted</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden md:flex flex-col items-end text-xs">
                <span className="font-semibold text-slate-700">{user.email}</span>
                <span className="text-emerald-500 font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                  Active Vault Connection
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-3 py-1.5 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer"
                id="logout-btn"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Close Vault</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-3 text-rose-800 text-sm">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Sync Incident Reported</p>
              <p className="opacity-90">{error}</p>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="stats-dashboard-grid">
          {[
            { label: 'Total Vault Items', count: stats.total, color: 'border-slate-200', icon: <KeyRound className="h-4 w-4 text-slate-500" /> },
            { label: 'SSH Keys', count: stats.ssh, color: 'border-indigo-100', icon: <Terminal className="h-4 w-4 text-indigo-500" /> },
            { label: 'API Tokens', count: stats.api, color: 'border-emerald-100', icon: <Code className="h-4 w-4 text-emerald-500" /> },
            { label: 'Database Credentials', count: stats.db, color: 'border-amber-100', icon: <Database className="h-4 w-4 text-amber-500" /> },
          ].map((stat, i) => (
            <div key={i} className={`bg-white p-4 rounded-2xl border ${stat.color} shadow-xs flex items-center justify-between`}>
              <div>
                <span className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{stat.label}</span>
                <span className="text-2xl font-bold text-slate-900 mt-1 block">{loading ? '...' : stat.count}</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                {stat.icon}
              </div>
            </div>
          ))}
        </div>

        {/* Search & Filter Controls */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center" id="search-filter-controls">
          
          {/* Leftside: Search & Pills */}
          <div className="flex-1 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="h-4.5 w-4.5" />
              </div>
              <input
                type="text"
                placeholder="Search by title or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all"
                id="search-input-field"
              />
            </div>

            {/* Category Dropdown */}
            <div className="relative">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="block w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all appearance-none cursor-pointer"
                id="category-filter-select"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
                <Folder className="h-4 w-4" />
              </div>
            </div>
          </div>

          {/* Rightside: Add Button */}
          <button
            onClick={() => handleOpenModal('add')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-950 hover:bg-slate-900 text-white rounded-xl text-sm font-semibold transition-all shadow-sm cursor-pointer whitespace-nowrap"
            id="add-credential-btn"
          >
            <Plus className="h-4 w-4" />
            <span>Store Secret</span>
          </button>
        </div>

        {/* Credentials Table View */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden" id="credentials-table-panel">
          {loading ? (
            <div className="py-24 text-center space-y-3">
              <RefreshCw className="h-8 w-8 text-indigo-500 animate-spin mx-auto" />
              <p className="text-sm font-medium text-slate-500">Unlocking cryptographic vault...</p>
            </div>
          ) : filteredCredentials.length === 0 ? (
            <div className="py-20 text-center max-w-sm mx-auto px-4">
              <div className="w-12 h-12 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Shield className="h-6 w-6 text-slate-400" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Your Vault is Empty</h3>
              <p className="text-sm text-slate-400 mt-1">
                {searchTerm || selectedCategory !== 'All' 
                  ? "No credentials match your active filters or query." 
                  : "No sensitive development credentials have been secured yet."}
              </p>
              {!(searchTerm || selectedCategory !== 'All') && (
                <button
                  onClick={() => handleOpenModal('add')}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold transition-all"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Secure first key</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-left">
                <thead className="bg-slate-50/70">
                  <tr>
                    <th scope="col" className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Credential Name / Title</th>
                    <th scope="col" className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                    <th scope="col" className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Last Updated</th>
                    <th scope="col" className="px-6 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredCredentials.map((cred) => {
                    const formattedDate = cred.updatedAt
                      ? new Date(cred.updatedAt.toDate ? cred.updatedAt.toDate() : cred.updatedAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Never';

                    return (
                      <tr 
                        key={cred.id} 
                        className="hover:bg-slate-50/50 transition-colors group cursor-pointer"
                        onClick={() => handleOpenModal('view', cred)}
                      >
                        {/* Title Column */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-slate-50 text-slate-600 rounded-xl border border-slate-100 group-hover:bg-indigo-50 group-hover:text-indigo-600 group-hover:border-indigo-100/50 transition-all shrink-0">
                              {getCategoryIcon(cred.category)}
                            </div>
                            <span className="text-sm font-bold text-slate-800 tracking-tight block max-w-xs truncate">{cred.title}</span>
                          </div>
                        </td>

                        {/* Category Column */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200/50">
                            {cred.category}
                          </span>
                        </td>

                        {/* Last Updated Column */}
                        <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-400 font-medium">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-slate-300" />
                            <span>{formattedDate}</span>
                          </div>
                        </td>

                        {/* Actions Column */}
                        <td className="px-6 py-4 whitespace-nowrap text-right text-xs font-medium" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenModal('view', cred)}
                              className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all"
                              title="Unlock & View secret"
                            >
                              <Eye className="h-4.5 w-4.5" />
                            </button>
                            <button
                              onClick={() => handleOpenModal('edit', cred)}
                              className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all"
                              title="Edit fields"
                            >
                              <Edit className="h-4.5 w-4.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Embedded Cryptographic Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <CredentialModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            mode={modalMode}
            credential={activeCredential}
            userId={user.uid}
            onSuccess={() => {}}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
