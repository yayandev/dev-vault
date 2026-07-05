import React, { useState, useEffect } from 'react';
import { Credential, CategoryType, CATEGORIES } from '../types';
import { encryptData, decryptData } from '../lib/crypto';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, collection, addDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { X, Eye, EyeOff, Copy, Check, Edit3, Trash2, Key, Folder, User, Server, FileText, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CredentialModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'view' | 'add' | 'edit';
  credential?: Credential | null;
  userId: string;
  onSuccess: () => void;
}

export default function CredentialModal({
  isOpen,
  onClose,
  mode: initialMode,
  credential,
  userId,
  onSuccess
}: CredentialModalProps) {
  const [mode, setMode] = useState<'view' | 'add' | 'edit'>(initialMode);
  
  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryType>('SSH Key');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [hostIp, setHostIp] = useState('');
  const [notes, setNotes] = useState('');

  // Reveal states (for view mode)
  const [revealUsername, setRevealUsername] = useState(false);
  const [revealPassword, setRevealPassword] = useState(false);
  const [revealHostIp, setRevealHostIp] = useState(false);
  const [revealNotes, setRevealNotes] = useState(false);

  // Decrypted cache states for viewing
  const [decryptedUser, setDecryptedUser] = useState('');
  const [decryptedPass, setDecryptedPass] = useState('');
  const [decryptedHost, setDecryptedHost] = useState('');
  const [decryptedNote, setDecryptedNote] = useState('');

  // UI state
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setShowDeleteConfirm(false);

    if (credential && (initialMode === 'view' || initialMode === 'edit')) {
      setTitle(credential.title);
      setCategory(credential.category as CategoryType);
      
      // Cache decrypted values for view or prepopulate edit
      const u = decryptData(credential.usernameEnc);
      const p = decryptData(credential.passwordEnc);
      const h = decryptData(credential.hostIpEnc);
      const n = decryptData(credential.notesEnc);

      setUsername(u);
      setPassword(p);
      setHostIp(h);
      setNotes(n);

      setDecryptedUser(u);
      setDecryptedPass(p);
      setDecryptedHost(h);
      setDecryptedNote(n);

      // Reset reveal toggles
      setRevealUsername(false);
      setRevealPassword(false);
      setRevealHostIp(false);
      setRevealNotes(false);
    } else {
      // Clear form for Add mode
      setTitle('');
      setCategory('SSH Key');
      setUsername('');
      setPassword('');
      setHostIp('');
      setNotes('');
    }
  }, [initialMode, credential, isOpen]);

  if (!isOpen) return null;

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) {
      setError('Title is required.');
      return;
    }

    setSaving(true);
    setError('');

    // Encrypt fields prior to Firestore operations
    const usernameEnc = encryptData(username);
    const passwordEnc = encryptData(password);
    const hostIpEnc = encryptData(hostIp);
    const notesEnc = encryptData(notes);

    try {
      if (mode === 'add') {
        const payload = {
          title,
          category,
          usernameEnc,
          passwordEnc,
          hostIpEnc,
          notesEnc,
          userId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        await addDoc(collection(db, 'credentials'), payload);
      } else if (mode === 'edit' && credential?.id) {
        const docRef = doc(db, 'credentials', credential.id);
        const payload = {
          title,
          category,
          usernameEnc,
          passwordEnc,
          hostIpEnc,
          notesEnc,
          updatedAt: serverTimestamp()
        };
        await updateDoc(docRef, payload);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError('Failed to save credential. Please verify rules and permissions.');
      handleFirestoreError(err, mode === 'add' ? OperationType.CREATE : OperationType.UPDATE, `credentials/${credential?.id || 'new'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!credential?.id) return;
    setDeleting(true);
    try {
      await deleteDoc(doc(db, 'credentials', credential.id));
      onSuccess();
      onClose();
    } catch (err: any) {
      setError('Permission denied: Unable to delete credential.');
      handleFirestoreError(err, OperationType.DELETE, `credentials/${credential.id}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" id="modal-overlay">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={onClose} />

      {/* Modal Box */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative bg-white rounded-2xl shadow-xl border border-slate-100 max-w-lg w-full overflow-hidden z-10"
        id="modal-content"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100/30 uppercase tracking-wider">
              {category}
            </span>
            <h3 className="text-lg font-bold text-slate-900 mt-1">
              {mode === 'view' ? title : mode === 'add' ? 'Add Credential' : 'Edit Credential'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all"
            id="close-modal-btn"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Box */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-800 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* View mode */}
          {mode === 'view' && (
            <div className="space-y-5" id="credential-view-container">
              {/* Username Field */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <User className="h-3.5 w-3.5 text-slate-400" /> Username / Identifier
                </span>
                <div className="flex items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="font-mono text-sm text-slate-800 break-all select-all">
                    {revealUsername ? decryptedUser : '••••••••••••'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setRevealUsername(!revealUsername)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                      title={revealUsername ? "Mask Field" : "Decrypt Field"}
                    >
                      {revealUsername ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    {revealUsername && (
                      <button
                        onClick={() => handleCopy(decryptedUser, 'username')}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                        title="Copy to clipboard"
                      >
                        {copiedField === 'username' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Password/Secret Field */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Key className="h-3.5 w-3.5 text-slate-400" /> Key / Password
                </span>
                <div className="flex items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="font-mono text-sm text-slate-800 break-all select-all">
                    {revealPassword ? decryptedPass : '••••••••••••'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setRevealPassword(!revealPassword)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                      id="reveal-password-btn"
                      title={revealPassword ? "Mask Field" : "Decrypt Field"}
                    >
                      {revealPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    {revealPassword && (
                      <button
                        onClick={() => handleCopy(decryptedPass, 'password')}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                        title="Copy to clipboard"
                      >
                        {copiedField === 'password' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Host / IP Field */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Server className="h-3.5 w-3.5 text-slate-400" /> Host / IP Address
                </span>
                <div className="flex items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="font-mono text-sm text-slate-800 break-all select-all">
                    {revealHostIp ? (decryptedHost || 'Not provided') : '••••••••••••'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setRevealHostIp(!revealHostIp)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                      title={revealHostIp ? "Mask Field" : "Decrypt Field"}
                    >
                      {revealHostIp ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    {revealHostIp && decryptedHost && (
                      <button
                        onClick={() => handleCopy(decryptedHost, 'host')}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                        title="Copy to clipboard"
                      >
                        {copiedField === 'host' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Notes Field */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <FileText className="h-3.5 w-3.5 text-slate-400" /> Notes & Metadata
                </span>
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                  <div className="flex justify-end">
                    <button
                      onClick={() => setRevealNotes(!revealNotes)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                      title={revealNotes ? "Mask Field" : "Decrypt Field"}
                    >
                      {revealNotes ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap font-sans break-all">
                    {revealNotes ? (decryptedNote || 'No additional notes.') : '••••••••••••••••••••••••'}
                  </p>
                </div>
              </div>

              {/* Metadata display */}
              {credential?.updatedAt && (
                <p className="text-xs text-slate-400 font-medium text-right pt-2 border-t border-slate-100">
                  Last decrypted & updated on: {new Date(credential.updatedAt.toDate ? credential.updatedAt.toDate() : credential.updatedAt).toLocaleString()}
                </p>
              )}
            </div>
          )}

          {/* Add & Edit form */}
          {(mode === 'add' || mode === 'edit') && (
            <form onSubmit={handleSubmit} className="space-y-5" id="credential-form">
              {/* Title Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Title / Name
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Production AWS DB, SSH Bastion Key"
                  className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all"
                />
              </div>

              {/* Category selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Category
                </label>
                <div className="relative">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryType)}
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all appearance-none cursor-pointer"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-400">
                    <Folder className="h-4 w-4" />
                  </div>
                </div>
              </div>

              {/* Username Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Username / Identity (Encrypted)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin, root, api_user"
                  className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all"
                />
              </div>

              {/* Password / Secret Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Password / Key Value (Encrypted)
                </label>
                <textarea
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Paste sensitive token, key, or secure password here"
                  className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-mono min-h-[80px] transition-all"
                />
              </div>

              {/* Host/IP Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Host / IP Address (Encrypted)
                </label>
                <input
                  type="text"
                  value={hostIp}
                  onChange={(e) => setHostIp(e.target.value)}
                  placeholder="e.g., 192.168.1.100, db.production.internal"
                  className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-all"
                />
              </div>

              {/* Notes Field */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Description & Notes (Encrypted)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add details, command examples, or metadata"
                  className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm min-h-[100px] transition-all"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          {/* Leftside action: delete trigger */}
          {mode !== 'add' && !showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-rose-200 hover:border-rose-300 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-all self-start sm:self-auto"
              id="delete-trigger-btn"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Credential</span>
            </button>
          ) : (
            <div />
          )}

          {/* Delete confirmation state */}
          {showDeleteConfirm && (
            <div className="flex-1 bg-rose-50 border border-rose-100 p-3 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3" id="delete-confirmation-banner">
              <span className="text-xs text-rose-950 font-medium">
                Are you sure? This action is irreversible.
              </span>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
                  id="confirm-delete-btn"
                >
                  {deleting ? (
                    <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
                  <span>Confirm Delete</span>
                </button>
              </div>
            </div>
          )}

          {/* Rightside standard actions */}
          {!showDeleteConfirm && (
            <div className="flex justify-end gap-2 shrink-0">
              {mode === 'view' ? (
                <>
                  <button
                    onClick={() => onClose()}
                    className="px-4 py-2 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => { setMode('edit'); setError(''); }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-all"
                    id="edit-mode-btn"
                  >
                    <Edit3 className="h-4 w-4" />
                    <span>Edit Details</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => mode === 'edit' ? setMode('view') : onClose()}
                    className="px-4 py-2 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={saving}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-900 text-white rounded-xl text-sm font-semibold shadow-sm transition-all flex items-center gap-2"
                    id="save-credential-btn"
                  >
                    {saving ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : null}
                    <span>{mode === 'add' ? 'Save Credential' : 'Save Changes'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
