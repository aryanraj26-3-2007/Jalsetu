import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Edit3,
  Gift,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  connectGoogleContacts,
  getWorkspaceAccessToken,
} from '../firebase';
import {
  ContactsAuthError,
  createGoogleContact,
  deleteGoogleContact,
  fetchMyGoogleProfile,
  listDirectoryContacts,
  listMyContacts,
  listOtherContacts,
  searchGoogleContacts,
  updateGoogleContact,
  type ContactWriteInput,
} from '../services/contactsService';
import type { GoogleContactItem } from '../types';
import { GoogleLogoIcon } from './JalSetuGraphics';

export interface PendingContactMutation {
  type: 'create' | 'update' | 'delete';
  target?: GoogleContactItem;
  input?: ContactWriteInput;
}

export function ContactConfirmationModal({
  pending,
  busy,
  onCancel,
  onConfirm,
}: {
  pending: PendingContactMutation | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pending, busy, onCancel]);

  if (!pending) return null;

  const isDelete = pending.type === 'delete';
  const title =
    pending.type === 'create'
      ? 'Confirm adding contact to Google Contacts'
      : pending.type === 'update'
        ? 'Confirm updating Google Contact'
        : 'Confirm deleting Google Contact';

  const summaryName =
    pending.type === 'delete'
      ? pending.target?.displayName || 'this contact'
      : [pending.input?.givenName, pending.input?.familyName].filter(Boolean).join(' ') ||
        'Unnamed contact';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#072457]/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-confirm-title"
      onClick={() => !busy && onCancel()}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-[#cfe0f2] shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isDelete ? 'bg-[#fef2f2] text-[#b91c1c]' : 'bg-[#e8f1fa] text-[#0b3a86]'
            }`}
          >
            {isDelete ? <AlertTriangle className="w-5 h-5" /> : <Users className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <h3 id="contact-confirm-title" className="font-display text-lg font-bold text-[#0b3a86]">
              {title}
            </h3>
            <p className="text-xs text-[#4a6f9c] mt-1">
              {isDelete
                ? 'This will permanently remove this entry from your Google Contacts.'
                : 'Review the exact contact details before syncing with your Google account.'}
            </p>
          </div>
        </div>

        <dl className="mt-4 rounded-xl bg-[#f8fbff] border border-[#dce9f6] p-4 space-y-2 text-xs">
          <div className="flex gap-2">
            <dt className="w-24 shrink-0 text-[#6d89ad]">Name</dt>
            <dd className="font-semibold text-[#0b3a86]">{summaryName}</dd>
          </div>
          {(pending.input?.phone || pending.target?.phone) && (
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-[#6d89ad]">Phone</dt>
              <dd className="font-mono text-[#0f294d]">
                {pending.type === 'delete' ? pending.target?.phone : pending.input?.phone}
              </dd>
            </div>
          )}
          {(pending.input?.email || pending.target?.email) && (
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-[#6d89ad]">Email</dt>
              <dd className="text-[#0f294d] break-all">
                {pending.type === 'delete' ? pending.target?.email : pending.input?.email}
              </dd>
            </div>
          )}
          {(pending.input?.address || pending.target?.address) && (
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-[#6d89ad]">Address</dt>
              <dd className="text-[#0f294d]">
                {pending.type === 'delete' ? pending.target?.address : pending.input?.address}
              </dd>
            </div>
          )}
          {pending.input?.notes && !isDelete && (
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-[#6d89ad]">Note</dt>
              <dd className="text-[#355a8a]">{pending.input.notes}</dd>
            </div>
          )}
        </dl>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-[#cfe0f2] text-sm font-semibold text-[#1d4f9a] hover:bg-[#f1f7fd] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-colors ${
              isDelete
                ? 'bg-[#b91c1c] hover:bg-[#991b1b]'
                : 'bg-[#0b3a86] hover:bg-[#082d69]'
            }`}
          >
            {busy
              ? 'Applying…'
              : isDelete
                ? 'Delete permanently'
                : pending.type === 'create'
                  ? 'Save to Google Contacts'
                  : 'Confirm update'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function GoogleConnectButton({
  label = 'Connect Google Contacts',
  busy = false,
  onClick,
}: {
  label?: string;
  busy?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onClick}
      className="inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-[#dadce0] text-[#1f1f1f] text-sm font-medium shadow-xs hover:bg-[#f8f9fa] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
    >
      <GoogleLogoIcon className="w-4 h-4 shrink-0" />
      <span>{busy ? 'Connecting…' : label}</span>
    </button>
  );
}

export function GoogleContactsPickerModal({
  open,
  onClose,
  onSelectContact,
  title = 'Pick recipient from Google Contacts',
  subtitle = 'Select a family member, neighbor, or office contact to autofill delivery phone and address.',
}: {
  open: boolean;
  onClose: () => void;
  onSelectContact: (contact: GoogleContactItem) => void;
  title?: string;
  subtitle?: string;
}) {
  const [tokenReady, setTokenReady] = useState(Boolean(getWorkspaceAccessToken()));
  const [connecting, setConnecting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'contacts' | 'other' | 'directory'>('contacts');
  const [myProfile, setMyProfile] = useState<GoogleContactItem | null>(null);
  const [contacts, setContacts] = useState<GoogleContactItem[]>([]);
  const [otherContacts, setOtherContacts] = useState<GoogleContactItem[]>([]);
  const [directoryContacts, setDirectoryContacts] = useState<GoogleContactItem[]>([]);

  const loadAll = useCallback(async (accessToken: string) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [profile, main, other, dir] = await Promise.all([
        fetchMyGoogleProfile(accessToken),
        listMyContacts(accessToken, 80),
        listOtherContacts(accessToken, 40).catch(() => []),
        listDirectoryContacts(accessToken),
      ]);
      setMyProfile(profile);
      setContacts(main);
      setOtherContacts(other);
      setDirectoryContacts(dir);
      setTokenReady(true);
    } catch (err) {
      if (err instanceof ContactsAuthError) {
        setTokenReady(false);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load Google Contacts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const tok = getWorkspaceAccessToken();
    setTokenReady(Boolean(tok));
    if (tok) {
      loadAll(tok);
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loadAll, onClose]);

  const handleConnect = async () => {
    setConnecting(true);
    setErrorMsg('');
    try {
      const tok = await connectGoogleContacts();
      await loadAll(tok);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google authorization was cancelled.');
    } finally {
      setConnecting(false);
    }
  };

  const activeList = useMemo(() => {
    const source =
      tab === 'contacts'
        ? contacts
        : tab === 'other'
          ? otherContacts
          : directoryContacts;
    const q = query.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q),
    );
  }, [tab, contacts, otherContacts, directoryContacts, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#072457]/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="picker-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[88vh] flex flex-col bg-white rounded-2xl border border-[#cfe0f2] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-[#e5eef8] flex items-start justify-between gap-4">
          <div>
            <h2 id="picker-modal-title" className="font-display text-xl font-bold text-[#0b3a86]">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-[#4a6f9c] mt-1">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contacts picker"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4a6f9c] hover:bg-[#e8f1fa]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {!tokenReady ? (
            <div className="rounded-xl bg-[#f8fbff] border border-[#dce9f6] p-6 text-center space-y-4">
              <p className="text-sm text-[#355a8a] max-w-md mx-auto">
                Grant temporary session access to read your Google Contacts and Google Profile details for 1-click delivery autofill.
              </p>
              <GoogleConnectButton busy={connecting} onClick={handleConnect} />
            </div>
          ) : (
            <>
              {myProfile && (myProfile.phone || myProfile.address || myProfile.email) && (
                <div className="rounded-xl bg-[#f1f7fd] border border-[#cfe0f2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0b3a86]">
                      My Google Profile · {myProfile.displayName}
                    </p>
                    <p className="text-xs text-[#355a8a] mt-0.5 truncate">
                      {myProfile.phone || 'No phone on profile'}
                      {myProfile.address ? ` · ${myProfile.address}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectContact(myProfile);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#0b3a86] text-white text-xs font-semibold hover:bg-[#082d69] whitespace-nowrap shrink-0"
                  >
                    Use my profile
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#6d89ad] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search name, phone, email, or address"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm focus:outline-none focus:border-[#2563eb]"
                  />
                </div>
                <div className="inline-flex p-1 rounded-xl bg-[#e8f1fa] border border-[#d4e4f4] shrink-0">
                  <button
                    type="button"
                    onClick={() => setTab('contacts')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      tab === 'contacts' ? 'bg-white text-[#0b3a86] shadow-xs' : 'text-[#4a6f9c]'
                    }`}
                  >
                    Contacts ({contacts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('other')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      tab === 'other' ? 'bg-white text-[#0b3a86] shadow-xs' : 'text-[#4a6f9c]'
                    }`}
                  >
                    Other ({otherContacts.length})
                  </button>
                  {directoryContacts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTab('directory')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        tab === 'directory' ? 'bg-white text-[#0b3a86] shadow-xs' : 'text-[#4a6f9c]'
                      }`}
                    >
                      Directory ({directoryContacts.length})
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <p className="text-sm text-[#4a6f9c] py-6 text-center">Loading Google Contacts…</p>
              ) : activeList.length === 0 ? (
                <p className="text-sm text-[#6d89ad] py-8 text-center">
                  No contacts matched your filter in this list.
                </p>
              ) : (
                <ul className="divide-y divide-[#e8f1fa] border border-[#dce9f6] rounded-xl overflow-hidden">
                  {activeList.map((person) => (
                    <li
                      key={`${person.sourceType}-${person.resourceName}`}
                      className="p-3.5 bg-white hover:bg-[#f8fbff] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#0b3a86] truncate">
                          {person.displayName}
                        </p>
                        <p className="text-xs text-[#4a6f9c] mt-0.5 truncate">
                          {person.phone ? (
                            <span className="font-mono">{person.phone}</span>
                          ) : (
                            'No phone'
                          )}
                          {person.email ? ` · ${person.email}` : ''}
                        </p>
                        {person.address && (
                          <p className="text-xs text-[#6d89ad] mt-0.5 truncate">{person.address}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectContact(person);
                          onClose();
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#ea580c] text-white text-xs font-semibold hover:bg-[#c2410c] whitespace-nowrap shrink-0"
                      >
                        Select
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3 py-2"
            >
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function GoogleContactsBookPanel({
  referralCode,
  onUseForDelivery,
  onToast,
}: {
  referralCode: string;
  onUseForDelivery: (contact: GoogleContactItem) => void;
  onToast: (msg: string) => void;
}) {
  const [tokenReady, setTokenReady] = useState(Boolean(getWorkspaceAccessToken()));
  const [connecting, setConnecting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'contacts' | 'other' | 'directory'>('contacts');
  const [myProfile, setMyProfile] = useState<GoogleContactItem | null>(null);
  const [contacts, setContacts] = useState<GoogleContactItem[]>([]);
  const [otherContacts, setOtherContacts] = useState<GoogleContactItem[]>([]);
  const [directoryContacts, setDirectoryContacts] = useState<GoogleContactItem[]>([]);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<GoogleContactItem | null>(null);
  const [formInput, setFormInput] = useState<ContactWriteInput>({
    givenName: '',
    familyName: '',
    phone: '',
    email: '',
    address: '',
    organization: '',
    notes: '',
  });
  const [pendingMutation, setPendingMutation] = useState<PendingContactMutation | null>(null);
  const [mutating, setMutating] = useState(false);

  const loadContactsData = useCallback(async (accessToken: string) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [profile, main, other, dir] = await Promise.all([
        fetchMyGoogleProfile(accessToken),
        listMyContacts(accessToken, 80),
        listOtherContacts(accessToken, 40).catch(() => []),
        listDirectoryContacts(accessToken),
      ]);
      setMyProfile(profile);
      setContacts(main);
      setOtherContacts(other);
      setDirectoryContacts(dir);
      setTokenReady(true);
    } catch (err) {
      if (err instanceof ContactsAuthError) {
        setTokenReady(false);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch Google Contacts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const tok = getWorkspaceAccessToken();
    setTokenReady(Boolean(tok));
    if (tok) {
      loadContactsData(tok);
    }
  }, [loadContactsData]);

  const handleConnect = async () => {
    setConnecting(true);
    setErrorMsg('');
    try {
      const tok = await connectGoogleContacts();
      await loadContactsData(tok);
      onToast('Connected Google Contacts');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to connect Google Contacts.');
    } finally {
      setConnecting(false);
    }
  };

  const handleServerSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const tok = getWorkspaceAccessToken();
    if (!tok) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const results = await searchGoogleContacts(tok, query);
      setTab('contacts');
      setContacts(results);
    } catch (err) {
      if (err instanceof ContactsAuthError) setTokenReady(false);
      setErrorMsg(err instanceof Error ? err.message : 'Contact search failed.');
    } finally {
      setLoading(false);
    }
  };

  const openCreateForm = () => {
    setEditingTarget(null);
    setFormInput({
      givenName: '',
      familyName: '',
      phone: '',
      email: '',
      address: '',
      organization: '',
      notes: 'JalSetu delivery contact',
    });
    setEditorOpen(true);
  };

  const openEditForm = (contact: GoogleContactItem) => {
    setEditingTarget(contact);
    setFormInput({
      givenName: contact.givenName || contact.displayName,
      familyName: contact.familyName,
      phone: contact.phone,
      email: contact.email,
      address: contact.address,
      organization: contact.organization,
      notes: contact.notes,
    });
    setEditorOpen(true);
  };

  const handleStageSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formInput.givenName.trim()) {
      setErrorMsg('First / contact name is required.');
      return;
    }
    setErrorMsg('');
    setPendingMutation(
      editingTarget
        ? { type: 'update', target: editingTarget, input: formInput }
        : { type: 'create', input: formInput },
    );
  };

  const executeConfirmedMutation = async () => {
    if (!pendingMutation) return;
    const tok = getWorkspaceAccessToken();
    if (!tok) {
      setPendingMutation(null);
      setTokenReady(false);
      setErrorMsg('Google Contacts session expired. Please reconnect.');
      return;
    }

    setMutating(true);
    setErrorMsg('');
    try {
      if (pendingMutation.type === 'create' && pendingMutation.input) {
        const created = await createGoogleContact(tok, pendingMutation.input);
        setContacts((prev) => [created, ...prev]);
        onToast(`Saved ${created.displayName} to Google Contacts`);
      } else if (
        pendingMutation.type === 'update' &&
        pendingMutation.target &&
        pendingMutation.input
      ) {
        const updated = await updateGoogleContact(
          tok,
          pendingMutation.target.resourceName,
          pendingMutation.target.etag,
          pendingMutation.input,
        );
        setContacts((prev) =>
          prev.map((c) => (c.resourceName === updated.resourceName ? updated : c)),
        );
        onToast(`Updated ${updated.displayName} in Google Contacts`);
      } else if (pendingMutation.type === 'delete' && pendingMutation.target) {
        await deleteGoogleContact(tok, pendingMutation.target.resourceName);
        setContacts((prev) =>
          prev.filter((c) => c.resourceName !== pendingMutation.target?.resourceName),
        );
        onToast(`Deleted ${pendingMutation.target.displayName} from Google Contacts`);
      }
      setPendingMutation(null);
      setEditorOpen(false);
      setEditingTarget(null);
    } catch (err) {
      if (err instanceof ContactsAuthError) setTokenReady(false);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update Google Contacts.');
      setPendingMutation(null);
    } finally {
      setMutating(false);
    }
  };

  const handleCopyInvite = (contact: GoogleContactItem) => {
    const shareOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${shareOrigin}/?ref=${encodeURIComponent(referralCode)}`;
    const invite = `Hi ${contact.givenName || contact.displayName}, try JalSetu for verified 20 L drinking water jars! Use referral code ${referralCode} to get ₹25 off your first order: ${shareUrl}`;
    navigator.clipboard?.writeText(invite);
    onToast(`Copied referral invite link for ${contact.displayName}`);
  };

  const visibleList = useMemo(() => {
    const src =
      tab === 'contacts'
        ? contacts
        : tab === 'other'
          ? otherContacts
          : directoryContacts;
    const q = query.trim().toLowerCase();
    if (!q) return src;
    return src.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q),
    );
  }, [tab, contacts, otherContacts, directoryContacts, query]);

  return (
    <div className="bg-white border border-[#cfe0f2] rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0b3a86]">
            Google Contacts &amp; Address Book
          </h2>
          <p className="text-xs text-[#4a6f9c] mt-0.5">
            Autofill family/office delivery details, save trusted water depots, or share your referral code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tokenReady ? (
            <>
              <button
                type="button"
                onClick={() => {
                  const tok = getWorkspaceAccessToken();
                  if (tok) loadContactsData(tok);
                }}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#cfe0f2] text-xs font-semibold text-[#1d4f9a] hover:bg-[#f1f7fd]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b3a86] text-white text-xs font-semibold hover:bg-[#082d69]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add contact
              </button>
            </>
          ) : (
            <GoogleConnectButton busy={connecting} onClick={handleConnect} />
          )}
        </div>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="text-xs font-medium text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3 py-2"
        >
          {errorMsg}
        </p>
      )}

      {!tokenReady ? (
        <div className="rounded-xl bg-[#f8fbff] border border-[#dce9f6] p-5 text-sm text-[#355a8a]">
          Connect Google Contacts in this session to view your profile details, search contacts, invite neighbors, or save supplier numbers directly to your Google Contacts.
        </div>
      ) : (
        <>
          {/* Google Profile Summary Strip */}
          {myProfile && (
            <div className="rounded-xl bg-[#f8fbff] border border-[#dce9f6] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0b3a86]">
                  <UserCheck className="w-4 h-4 text-[#15803d]" />
                  <span>Google Profile: {myProfile.displayName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onUseForDelivery(myProfile)}
                  className="text-xs font-semibold text-[#ea580c] hover:underline"
                >
                  Copy profile into delivery form →
                </button>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#4a6f9c]">
                {myProfile.phone && (
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Phone className="w-3 h-3" /> {myProfile.phone}
                  </span>
                )}
                {myProfile.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3 h-3" /> {myProfile.email}
                  </span>
                )}
                {myProfile.address && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {myProfile.address}
                  </span>
                )}
                {myProfile.organization && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3 h-3" /> {myProfile.organization}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Create / Edit Inline Panel */}
          {editorOpen && (
            <form
              onSubmit={handleStageSave}
              className="rounded-xl border border-[#9cc6ea] bg-[#f8fbff] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm text-[#0b3a86]">
                  {editingTarget ? `Edit ${editingTarget.displayName}` : 'New Google Contact'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setEditorOpen(false);
                    setEditingTarget(null);
                  }}
                  className="text-xs font-semibold text-[#6d89ad] hover:text-[#0b3a86]"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="First or shop name *"
                  value={formInput.givenName}
                  onChange={(e) => setFormInput((f) => ({ ...f, givenName: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-[#cfe0f2] bg-white text-sm"
                />
                <input
                  type="text"
                  placeholder="Last name (optional)"
                  value={formInput.familyName || ''}
                  onChange={(e) => setFormInput((f) => ({ ...f, familyName: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-[#cfe0f2] bg-white text-sm"
                />
                <input
                  type="tel"
                  placeholder="Phone (+91 98300 00000)"
                  value={formInput.phone}
                  onChange={(e) => setFormInput((f) => ({ ...f, phone: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-[#cfe0f2] bg-white font-mono text-sm"
                />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={formInput.email || ''}
                  onChange={(e) => setFormInput((f) => ({ ...f, email: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-[#cfe0f2] bg-white text-sm"
                />
                <input
                  type="text"
                  placeholder="Street address"
                  value={formInput.address || ''}
                  onChange={(e) => setFormInput((f) => ({ ...f, address: e.target.value }))}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#cfe0f2] bg-white text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ea580c] text-white text-xs font-semibold hover:bg-[#c2410c]"
                >
                  <Check className="w-3.5 h-3.5" />
                  Review &amp; save
                </button>
              </div>
            </form>
          )}

          {/* Search & Tabs */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <form onSubmit={handleServerSearch} className="flex gap-2 flex-1">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6d89ad] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search contacts by name or phone…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#cfe0f2] bg-[#f8fbff] text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#e8f1fa] text-[#0b3a86] text-xs font-semibold hover:bg-[#d5e6f7]"
              >
                Search
              </button>
            </form>

            <div className="inline-flex p-1 rounded-xl bg-[#e8f1fa] border border-[#d4e4f4] self-start">
              <button
                type="button"
                onClick={() => setTab('contacts')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  tab === 'contacts' ? 'bg-white text-[#0b3a86] shadow-xs' : 'text-[#4a6f9c]'
                }`}
              >
                Contacts ({contacts.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('other')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  tab === 'other' ? 'bg-white text-[#0b3a86] shadow-xs' : 'text-[#4a6f9c]'
                }`}
              >
                Other ({otherContacts.length})
              </button>
              {directoryContacts.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTab('directory')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    tab === 'directory' ? 'bg-white text-[#0b3a86] shadow-xs' : 'text-[#4a6f9c]'
                  }`}
                >
                  Directory ({directoryContacts.length})
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-[#4a6f9c] py-6 text-center">Syncing contacts…</p>
          ) : visibleList.length === 0 ? (
            <p className="text-sm text-[#6d89ad] py-6 text-center">
              No contacts found in this view.
            </p>
          ) : (
            <ul className="divide-y divide-[#e8f1fa] border border-[#dce9f6] rounded-xl overflow-hidden max-h-96 overflow-y-auto">
              {visibleList.map((person) => (
                <li
                  key={`${person.sourceType}-${person.resourceName}`}
                  className="p-3.5 bg-white hover:bg-[#f8fbff] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#0b3a86] truncate">
                      {person.displayName}
                    </p>
                    <p className="text-xs text-[#4a6f9c] mt-0.5 truncate">
                      {person.phone ? (
                        <span className="font-mono">{person.phone}</span>
                      ) : (
                        'No phone'
                      )}
                      {person.email ? ` · ${person.email}` : ''}
                      {person.address ? ` · ${person.address}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUseForDelivery(person)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#e8f1fa] text-[#0b3a86] text-xs font-semibold hover:bg-[#d5e6f7]"
                    >
                      Use address
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(person)}
                      title="Copy referral invite"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#fed7aa] text-[#c2410c] text-xs font-semibold hover:bg-[#fff7ed]"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Invite
                    </button>
                    {person.sourceType === 'contact' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(person)}
                          aria-label={`Edit ${person.displayName}`}
                          className="p-1.5 rounded-lg text-[#4a6f9c] hover:bg-[#e8f1fa] hover:text-[#0b3a86]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingMutation({ type: 'delete', target: person })}
                          aria-label={`Delete ${person.displayName}`}
                          className="p-1.5 rounded-lg text-[#b91c1c] hover:bg-[#fef2f2]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <ContactConfirmationModal
        pending={pendingMutation}
        busy={mutating}
        onCancel={() => !mutating && setPendingMutation(null)}
        onConfirm={executeConfirmedMutation}
      />
    </div>
  );
}
