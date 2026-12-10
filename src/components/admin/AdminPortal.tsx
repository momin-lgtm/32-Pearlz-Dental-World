import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  Download,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Stethoscope,
  Trash2,
  Upload,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminUser,
  AppointmentInquiry,
  ChatConversation,
  ChatLead,
  ClinicInfo,
  ContactSubmission,
  DentalService,
  DentistProfile,
  GalleryCategory,
  GalleryItem,
  InquiryStatus,
  LeadNote,
  LeadRecord,
  LeadStatus,
  SeoSettings,
  ServiceCategory,
  TestimonialItem,
  UserRole,
  WebsiteContent,
} from '../../types/clinic.ts';

interface AdminPortalProps {
  onBackToSite: () => void;
  onSiteDataChanged: () => void;
}

type AdminTab =
  | 'overview'
  | 'appointments'
  | 'contacts'
  | 'leads'
  | 'services'
  | 'gallery'
  | 'testimonials'
  | 'dentist'
  | 'clinic'
  | 'seo'
  | 'users';

interface DashboardPayload {
  appointments: AppointmentInquiry[];
  contacts: ContactSubmission[];
  chatLeads: ChatLead[];
  leads: LeadRecord[];
  conversations: ChatConversation[];
  leadNotes: LeadNote[];
  services: DentalService[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  clinicInfo: ClinicInfo;
  dentistProfile: DentistProfile;
  seoSettings: SeoSettings;
  websiteContent: WebsiteContent;
  users: AdminUser[];
}

const LEAD_STATUS_META: Record<LeadStatus, { label: string; badgeClass: string }> = {
  new: {
    label: 'New',
    badgeClass: 'bg-[#EAF4FB] text-[#1769AA] border border-[#1769AA]/25',
  },
  contacted: {
    label: 'Contacted',
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  converted: {
    label: 'Converted',
    badgeClass: 'bg-[#1769AA] text-white border border-[#1769AA]',
  },
  closed: {
    label: 'Closed',
    badgeClass: 'bg-[#F5F8FA] text-[#687C8F] border border-[#DCE7EF]',
  },
};

export default function AdminPortal({
  onBackToSite,
  onSiteDataChanged,
}: AdminPortalProps) {
  // Token kept strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [envPasscodeActive, setEnvPasscodeActive] = useState(false);

  // Auth form state
  const [authName, setAuthName] = useState('Dr. Goldie Bali');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [toast, setToast] = useState('');

  // Appointments filters
  const [aptFilter, setAptFilter] = useState<'all' | InquiryStatus>('all');
  const [aptQuery, setAptQuery] = useState('');

  // Leads CRM state
  const [leadSearch, setLeadSearch] = useState('');
  const [leadServiceFilter, setLeadServiceFilter] = useState('all');
  const [leadStatusFilter, setLeadStatusFilter] = useState<'all' | LeadStatus>('all');
  const [leadSort, setLeadSort] = useState<'newest' | 'oldest'>('newest');
  const [exportingCsv, setExportingCsv] = useState(false);
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [selectedLeadConv, setSelectedLeadConv] = useState<ChatConversation | null>(null);
  const [selectedLeadNotes, setSelectedLeadNotes] = useState<LeadNote[]>([]);
  const [loadingLeadDetails, setLoadingLeadDetails] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Local editable drafts
  const [clinicDraft, setClinicDraft] = useState<ClinicInfo | null>(null);
  const [dentistDraft, setDentistDraft] = useState<DentistProfile | null>(null);
  const [qualificationsText, setQualificationsText] = useState('');
  const [specializationsText, setSpecializationsText] = useState('');
  const [seoDraft, setSeoDraft] = useState<SeoSettings | null>(null);
  const [contentDraft, setContentDraft] = useState<WebsiteContent | null>(null);

  // New item forms
  const [newServiceTitle, setNewServiceTitle] = useState('');
  const [newServiceCat, setNewServiceCat] = useState<ServiceCategory>('Preventive & General');
  const [newServiceDesc, setNewServiceDesc] = useState('');

  const [newGalTitle, setNewGalTitle] = useState('');
  const [newGalCat, setNewGalCat] = useState<GalleryCategory>('Clinic Interiors');
  const [newGalCaption, setNewGalCaption] = useState('');
  const [newGalData, setNewGalData] = useState('');
  const [newGalUrl, setNewGalUrl] = useState('');
  const [newGalAuthentic, setNewGalAuthentic] = useState(true);

  const [newTestName, setNewTestName] = useState('');
  const [newTestTreat, setNewTestTreat] = useState('');
  const [newTestQuote, setNewTestQuote] = useState('');
  const [newTestRating, setNewTestRating] = useState(5);
  const [newTestVerified, setNewTestVerified] = useState(true);
  const [newTestApproved, setNewTestApproved] = useState(true);

  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('staff');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((res) => {
        setNeedsBootstrap(Boolean(res.needsBootstrap));
        setEnvPasscodeActive(Boolean(res.envPasscodeActive));
      })
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, []);

  const loadDashboard = useCallback(async (authToken: string) => {
    setLoadingDash(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const payload = (await res.json()) as DashboardPayload;
      setData(payload);
      setClinicDraft(payload.clinicInfo);
      setDentistDraft(payload.dentistProfile);
      setQualificationsText(payload.dentistProfile.qualifications.join('\n'));
      setSpecializationsText(payload.dentistProfile.specializations.join('\n'));
      setSeoDraft(payload.seoSettings);
      setContentDraft(payload.websiteContent);
    } finally {
      setLoadingDash(false);
    }
  }, []);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (authBusy) return;
    setAuthError('');
    setAuthBusy(true);

    try {
      const endpoint = needsBootstrap ? '/api/admin/bootstrap' : '/api/admin/login';
      const body = needsBootstrap
        ? { name: authName.trim(), email: authEmail.trim(), password: authPassword }
        : { email: authEmail.trim(), password: authPassword };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await res.json();
      if (!res.ok) {
        setAuthError(result?.error || 'Authentication failed.');
        return;
      }

      setToken(result.token);
      setCurrentUser(result.user);
      setNeedsBootstrap(false);
      setAuthPassword('');
      window.history.pushState({}, '', '/admin');
      await loadDashboard(result.token);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setCurrentUser(null);
    setData(null);
    setSelectedLead(null);
    window.history.pushState({}, '', '/admin/login');
  };

  const authFetch = async (url: string, options: RequestInit = {}) => {
    if (!token) throw new Error('No token');
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error || 'Request failed');
    }
    return json;
  };

  const readImageFile = (file: File, onLoaded: (dataUrl: string) => void) => {
    if (file.size > 2.8 * 1024 * 1024) {
      notify('Image must be under 2.8 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const openLeadDetails = async (lead: LeadRecord) => {
    setSelectedLead(lead);
    setNewNoteText('');

    const fallbackConv =
      data?.conversations?.find(
        (c) =>
          (lead.conversationId &&
            (c.id === lead.conversationId || c.sessionId === lead.conversationId)) ||
          c.leadId === lead.id,
      ) ?? null;
    const fallbackNotes = (data?.leadNotes || []).filter((n) => n.leadId === lead.id);
    setSelectedLeadConv(fallbackConv);
    setSelectedLeadNotes(fallbackNotes);

    if (!token) return;
    setLoadingLeadDetails(true);
    try {
      const detail = await authFetch(`/api/leads/${lead.id}`);
      if (detail.lead) setSelectedLead(detail.lead);
      setSelectedLeadConv(detail.conversation ?? null);
      if (Array.isArray(detail.notes)) setSelectedLeadNotes(detail.notes);
    } catch {
      // Retain local fallback state if request fails
    } finally {
      setLoadingLeadDetails(false);
    }
  };

  const handleExportCsv = async () => {
    if (!token || exportingCsv) return;
    setExportingCsv(true);
    try {
      const res = await fetch('/api/leads/export/csv', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        notify('Could not export CSV');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = '32-pearlz-leads.csv';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      notify('CSV exported');
    } catch {
      notify('Export failed');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleUpdateLeadStatus = async (leadId: string, status: LeadStatus) => {
    if (!token) return;
    const res = await authFetch(`/api/leads/${leadId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.lead && selectedLead?.id === leadId) {
      setSelectedLead(res.lead);
    }
    await loadDashboard(token);
    notify('Lead status updated');
  };

  const handleAddLeadNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !selectedLead || !newNoteText.trim() || savingNote) return;
    setSavingNote(true);
    try {
      const res = await authFetch(`/api/leads/${selectedLead.id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ note: newNoteText.trim() }),
      });
      if (res.note) {
        setSelectedLeadNotes((prev) => [res.note, ...prev]);
      }
      setNewNoteText('');
      await loadDashboard(token);
      notify('Follow-up note added');
    } catch {
      notify('Could not save note');
    } finally {
      setSavingNote(false);
    }
  };

  const leadStats = useMemo(() => {
    const items = data?.leads || [];
    const total = items.length;
    const newCount = items.filter((l) => l.status === 'new').length;
    const contacted = items.filter((l) => l.status === 'contacted').length;
    const converted = items.filter((l) => l.status === 'converted').length;
    const pendingFollowUps = newCount + contacted;
    return { total, newCount, contacted, converted, pendingFollowUps };
  }, [data?.leads]);

  const leadServiceOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of data?.services || []) {
      set.add(s.title);
    }
    for (const l of data?.leads || []) {
      if (l.service) set.add(l.service);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data?.services, data?.leads]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    const list = (data?.leads || []).filter((l) => {
      const matchesStatus = leadStatusFilter === 'all' || l.status === leadStatusFilter;
      const matchesService = leadServiceFilter === 'all' || l.service === leadServiceFilter;
      const matchesSearch =
        !q ||
        l.patientName.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.service.toLowerCase().includes(q);
      return matchesStatus && matchesService && matchesSearch;
    });
    return [...list].sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return leadSort === 'oldest' ? ta - tb : tb - ta;
    });
  }, [data?.leads, leadSearch, leadServiceFilter, leadStatusFilter, leadSort]);

  const fieldClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-sm text-[#152B40] placeholder:text-[#687C8F]/75 focus:border-[#1769AA] focus:bg-white transition-colors';

  // Unauthenticated View (/admin/login)
  if (!token || !currentUser) {
    return (
      <div className="min-h-screen bg-[#F5F8FA] text-[#152B40] flex flex-col justify-center px-4 py-12">
        <div className="max-w-md w-full mx-auto space-y-6">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1769AA] hover:text-[#123B60] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to 32 Pearlz Dental World
            </button>
          </div>

          <div className="rounded-3xl bg-white border border-[#DCE7EF] shadow-xl p-8 space-y-6">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-[#EAF4FB] border border-[#DCE7EF] flex items-center justify-center text-[#1769AA]">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="font-display text-2xl font-bold text-[#123B60]">
                {needsBootstrap ? 'Claim Clinic Admin Portal' : 'Clinic Admin Sign In'}
              </h1>
              <p className="text-sm text-[#687C8F] leading-relaxed">
                {needsBootstrap
                  ? 'Set up the primary administrator account for 32 Pearlz Dental World. This one-time setup locks automatically once saved.'
                  : envPasscodeActive
                    ? 'Sign in with your administrator email and configured passcode or team password.'
                    : 'Sign in with your clinic administrator or staff credentials.'}
              </p>
            </div>

            {statusLoading ? (
              <p className="text-sm text-[#687C8F] py-4">Checking portal status...</p>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {needsBootstrap && (
                  <div>
                    <label className="block text-xs font-semibold text-[#123B60] mb-1.5">
                      Administrator Name
                    </label>
                    <input
                      type="text"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className={fieldClass}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#123B60] mb-1.5">
                    {envPasscodeActive && !needsBootstrap
                      ? 'Email (optional with passcode)'
                      : 'Email Address'}
                  </label>
                  <input
                    type="email"
                    required={!envPasscodeActive || needsBootstrap}
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="doctor@32pearlz.com"
                    className={fieldClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#123B60] mb-1.5">
                    {needsBootstrap ? 'Create Admin Password (min 8 chars)' : 'Password / Passcode'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={needsBootstrap ? 8 : 4}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className={fieldClass}
                  />
                </div>

                {authError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
                >
                  {authBusy
                    ? 'Verifying...'
                    : needsBootstrap
                      ? 'Create Admin Account & Enter'
                      : 'Sign In to Dashboard'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = currentUser.role === 'admin';

  const navTabs: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'leads', label: 'Leads & Enquiries', icon: MessageSquare },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'contacts', label: 'Contact Inquiries', icon: Mail },
    { id: 'services', label: 'Services', icon: Stethoscope, adminOnly: true },
    { id: 'gallery', label: 'Gallery', icon: Camera },
    { id: 'testimonials', label: 'Testimonials', icon: Star },
    { id: 'dentist', label: 'Dentist Profile', icon: UserRound, adminOnly: true },
    { id: 'clinic', label: 'Clinic Info & Hours', icon: Settings, adminOnly: true },
    { id: 'seo', label: 'SEO & Content', icon: Globe, adminOnly: true },
    { id: 'users', label: 'Team & Roles', icon: Users, adminOnly: true },
  ];

  const visibleTabs = navTabs.filter((t) => !t.adminOnly || isAdmin);
  const currentTabLabel = visibleTabs.find((t) => t.id === activeTab)?.label || 'Overview';

  const filteredAppointments = (data?.appointments || []).filter((a) => {
    const matchesStatus = aptFilter === 'all' || a.status === aptFilter;
    const q = aptQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.patientName.toLowerCase().includes(q) ||
      a.phone.toLowerCase().includes(q) ||
      a.preferredService.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-[#F5F8FA] text-[#152B40] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#DCE7EF] p-5 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div className="space-y-1">
            <p className="font-display text-base font-bold text-[#123B60] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#1769AA]" aria-hidden="true" />
              <span>32 Pearlz Portal</span>
            </p>
            <p className="text-xs text-[#687C8F]">
              {currentUser.name} · {currentUser.role.toUpperCase()}
            </p>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1769AA] text-white shadow-xs'
                      : 'text-[#687C8F] hover:bg-[#EAF4FB] hover:text-[#123B60]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </span>
                  {tab.id === 'leads' && leadStats.newCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-[#EAF4FB] text-[#1769AA]'
                      }`}
                    >
                      {leadStats.newCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2 pt-4 border-t border-[#DCE7EF]">
          <button
            type="button"
            onClick={onBackToSite}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#DCE7EF] text-xs font-semibold text-[#152B40] hover:border-[#1769AA] hover:text-[#1769AA] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            View Public Site
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Breadcrumb Bar */}
        <header className="h-16 px-6 lg:px-8 bg-white border-b border-[#DCE7EF] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#687C8F] truncate">
            <span>32 Pearlz Dental World</span>
            <span>/</span>
            <span className="font-semibold text-[#123B60]">{currentTabLabel}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {toast && (
              <span className="text-xs font-semibold text-[#1769AA] bg-[#EAF4FB] border border-[#DCE7EF] px-3 py-1.5 rounded-lg">
                {toast}
              </span>
            )}
            <button
              type="button"
              onClick={onBackToSite}
              className="lg:hidden px-3 py-1.5 rounded-lg border border-[#DCE7EF] text-xs font-semibold text-[#152B40]"
            >
              Site
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden px-3 py-1.5 rounded-lg text-xs font-semibold text-red-700"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full space-y-6">
          {loadingDash || !data ? (
            <div className="rounded-2xl bg-white border border-[#DCE7EF] p-8 text-sm text-[#687C8F]">
              Loading clinic workspace...
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        label: 'Leads & Enquiries',
                        value: leadStats.total,
                        sub: `${leadStats.pendingFollowUps} pending follow-ups`,
                        tab: 'leads' as AdminTab,
                      },
                      {
                        label: 'Appointment Inquiries',
                        value: data.appointments.length,
                        sub: `${data.appointments.filter((a) => a.status === 'pending_review').length} pending review`,
                        tab: 'appointments' as AdminTab,
                      },
                      {
                        label: 'Contact Messages',
                        value: data.contacts.length,
                        sub: `${data.contacts.filter((c) => c.status === 'new').length} new`,
                        tab: 'contacts' as AdminTab,
                      },
                      {
                        label: 'Active Services',
                        value: data.services.filter((s) => s.active).length,
                        sub: `${data.gallery.length} gallery items`,
                        tab: 'services' as AdminTab,
                      },
                    ].map((stat) => (
                      <button
                        key={stat.label}
                        type="button"
                        onClick={() => {
                          if (stat.tab !== 'services' || isAdmin) setActiveTab(stat.tab);
                        }}
                        className="text-left rounded-2xl bg-white border border-[#DCE7EF] hover:border-[#1769AA]/60 transition-colors p-5 space-y-1 cursor-pointer"
                      >
                        <p className="text-xs font-medium text-[#687C8F]">{stat.label}</p>
                        <p className="font-display text-2xl font-bold text-[#123B60] tabular-nums">
                          {stat.value}
                        </p>
                        <p className="text-xs text-[#1769AA] font-medium tabular-nums">{stat.sub}</p>
                      </button>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-white border border-[#DCE7EF] p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-[#123B60]">
                        Recent Leads & Enquiries
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('leads')}
                        className="text-xs font-semibold text-[#1769AA] hover:text-[#123B60] cursor-pointer"
                      >
                        Open CRM
                      </button>
                    </div>
                    {data.leads.length === 0 ? (
                      <p className="text-sm text-[#687C8F]">
                        No leads captured yet from the AI receptionist or lead forms.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                          <thead>
                            <tr className="border-b border-[#DCE7EF] text-[#687C8F]">
                              <th className="py-2.5 pr-4 font-medium">Patient Name</th>
                              <th className="py-2.5 pr-4 font-medium">Phone</th>
                              <th className="py-2.5 pr-4 font-medium">Service</th>
                              <th className="py-2.5 pr-4 font-medium">Source</th>
                              <th className="py-2.5 font-medium">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.leads.slice(0, 6).map((lead) => (
                              <tr key={lead.id} className="border-b border-[#DCE7EF]/60">
                                <td className="py-3 pr-4 font-medium text-[#123B60]">
                                  {lead.patientName}
                                </td>
                                <td className="py-3 pr-4 tabular-nums">{lead.phone}</td>
                                <td className="py-3 pr-4">{lead.service}</td>
                                <td className="py-3 pr-4 text-[#687C8F]">{lead.source}</td>
                                <td className="py-3 capitalize">
                                  <span
                                    className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${
                                      LEAD_STATUS_META[lead.status]?.badgeClass || ''
                                    }`}
                                  >
                                    {LEAD_STATUS_META[lead.status]?.label || lead.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* LEADS & ENQUIRIES CRM TAB */}
              {activeTab === 'leads' && (
                <div className="space-y-6">
                  {/* 5 CRM Summary Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {[
                      { label: 'Total Leads', value: leadStats.total, accent: 'text-[#123B60]' },
                      { label: 'New Leads', value: leadStats.newCount, accent: 'text-[#1769AA]' },
                      {
                        label: 'Contacted Leads',
                        value: leadStats.contacted,
                        accent: 'text-amber-700',
                      },
                      {
                        label: 'Converted Leads',
                        value: leadStats.converted,
                        accent: 'text-[#1769AA]',
                      },
                      {
                        label: 'Pending Follow-ups',
                        value: leadStats.pendingFollowUps,
                        accent: 'text-[#123B60]',
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded-2xl bg-white border border-[#DCE7EF] p-4 space-y-1"
                      >
                        <p className="text-xs font-medium text-[#687C8F]">{card.label}</p>
                        <p className={`font-display text-2xl font-bold tabular-nums ${card.accent}`}>
                          {card.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* CRM Filters, Search, Sort & CSV Export */}
                  <div className="rounded-2xl bg-white border border-[#DCE7EF] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
                      <div className="relative flex-1 min-w-[200px] max-w-xs">
                        <Search className="w-4 h-4 text-[#687C8F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={leadSearch}
                          onChange={(e) => setLeadSearch(e.target.value)}
                          placeholder="Search name, phone, email, service..."
                          className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-xs sm:text-sm text-[#152B40] focus:border-[#1769AA] focus:bg-white"
                        />
                      </div>

                      <select
                        aria-label="Filter by service"
                        value={leadServiceFilter}
                        onChange={(e) => setLeadServiceFilter(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-xs font-medium text-[#152B40]"
                      >
                        <option value="all">All Services</option>
                        {leadServiceOptions.map((srv) => (
                          <option key={srv} value={srv}>
                            {srv}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Filter by status"
                        value={leadStatusFilter}
                        onChange={(e) =>
                          setLeadStatusFilter(e.target.value as 'all' | LeadStatus)
                        }
                        className="px-3 py-2 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-xs font-medium text-[#152B40]"
                      >
                        <option value="all">All Statuses</option>
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="converted">Converted</option>
                        <option value="closed">Closed</option>
                      </select>

                      <select
                        aria-label="Sort leads"
                        value={leadSort}
                        onChange={(e) => setLeadSort(e.target.value as 'newest' | 'oldest')}
                        className="px-3 py-2 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-xs font-medium text-[#152B40]"
                      >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportCsv}
                      disabled={exportingCsv}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1769AA] text-white text-xs font-semibold hover:bg-[#123B60] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {exportingCsv ? 'Exporting...' : 'Export CSV'}
                    </button>
                  </div>

                  {/* Lead Management Table */}
                  <div className="rounded-2xl bg-white border border-[#DCE7EF] overflow-hidden">
                    {filteredLeads.length === 0 ? (
                      <div className="p-10 text-center space-y-1.5">
                        <MessageSquare className="w-6 h-6 text-[#1769AA] mx-auto" />
                        <p className="font-display text-sm font-semibold text-[#123B60]">
                          No leads match your current filter
                        </p>
                        <p className="text-xs text-[#687C8F]">
                          Leads captured by the AI Dental Receptionist or inquiry endpoints appear here automatically.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                          <thead>
                            <tr className="bg-[#F5F8FA] border-b border-[#DCE7EF] text-[#687C8F]">
                              <th className="py-3 px-4 font-semibold">Patient Name</th>
                              <th className="py-3 px-4 font-semibold">Phone</th>
                              <th className="py-3 px-4 font-semibold">Email</th>
                              <th className="py-3 px-4 font-semibold">Service</th>
                              <th className="py-3 px-4 font-semibold">Source</th>
                              <th className="py-3 px-4 font-semibold">Date</th>
                              <th className="py-3 px-4 font-semibold">Status</th>
                              <th className="py-3 px-4 font-semibold text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredLeads.map((lead) => (
                              <tr
                                key={lead.id}
                                className="border-b border-[#DCE7EF]/70 hover:bg-[#F5F8FA]/70 transition-colors"
                              >
                                <td className="py-3.5 px-4 font-semibold text-[#123B60] whitespace-nowrap">
                                  {lead.patientName}
                                </td>
                                <td className="py-3.5 px-4 tabular-nums whitespace-nowrap text-[#152B40]">
                                  {lead.phone}
                                </td>
                                <td className="py-3.5 px-4 text-[#687C8F] max-w-[180px] truncate">
                                  {lead.email || '—'}
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap text-[#152B40]">
                                  {lead.service}
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap text-[#687C8F]">
                                  {lead.source}
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap tabular-nums text-[#687C8F]">
                                  {new Date(lead.createdAt).toLocaleDateString()}
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  <span
                                    className={`inline-flex px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                      LEAD_STATUS_META[lead.status]?.badgeClass || ''
                                    }`}
                                  >
                                    {LEAD_STATUS_META[lead.status]?.label || lead.status}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openLeadDetails(lead)}
                                      className="px-3 py-1.5 rounded-lg bg-[#EAF4FB] text-[#1769AA] hover:bg-[#1769AA] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                                    >
                                      View Details
                                    </button>
                                    {isAdmin && (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await authFetch(`/api/leads/${lead.id}`, {
                                            method: 'DELETE',
                                          });
                                          if (selectedLead?.id === lead.id) {
                                            setSelectedLead(null);
                                          }
                                          await loadDashboard(token);
                                          notify('Lead deleted');
                                        }}
                                        aria-label={`Delete lead ${lead.patientName}`}
                                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* APPOINTMENTS TAB */}
              {activeTab === 'appointments' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      value={aptQuery}
                      onChange={(e) => setAptQuery(e.target.value)}
                      placeholder="Search patient name, phone, or service..."
                      className="px-4 py-2.5 rounded-xl bg-white border border-[#DCE7EF] text-sm w-full sm:w-72"
                    />
                    <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-white border border-[#DCE7EF]">
                      {(
                        [
                          'all',
                          'pending_review',
                          'contacted',
                          'confirmed',
                          'completed',
                          'cancelled',
                        ] as const
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAptFilter(st)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                            aptFilter === st
                              ? 'bg-[#1769AA] text-white'
                              : 'text-[#687C8F] hover:bg-[#EAF4FB] hover:text-[#123B60]'
                          }`}
                        >
                          {st.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredAppointments.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#DCE7EF] p-8 text-sm text-[#687C8F] text-center">
                      No matching appointment inquiries found.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredAppointments.map((apt) => (
                        <div
                          key={apt.id}
                          className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <h3 className="font-display text-base font-bold text-[#123B60]">
                                {apt.patientName}
                              </h3>
                              <p className="text-xs text-[#687C8F] tabular-nums mt-0.5">
                                {apt.phone}
                                {apt.email ? ` · ${apt.email}` : ''} · Submitted{' '}
                                {new Date(apt.createdAt).toLocaleDateString()}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={`https://wa.me/${apt.phone.replace(/\D/g, '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF4FB] text-xs font-semibold text-[#1769AA] hover:bg-[#1769AA] hover:text-white transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WhatsApp
                              </a>
                              <select
                                value={apt.status}
                                onChange={async (e) => {
                                  const status = e.target.value as InquiryStatus;
                                  await authFetch(`/api/admin/appointments/${apt.id}`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({ status }),
                                  });
                                  await loadDashboard(token);
                                  notify('Appointment status updated');
                                }}
                                className="px-3 py-1.5 rounded-lg border border-[#DCE7EF] text-xs font-semibold bg-[#F5F8FA] text-[#152B40]"
                              >
                                <option value="pending_review">Pending Review</option>
                                <option value="contacted">Contacted</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await authFetch(`/api/admin/appointments/${apt.id}`, {
                                      method: 'DELETE',
                                    });
                                    await loadDashboard(token);
                                    notify('Inquiry deleted');
                                  }}
                                  aria-label="Delete inquiry"
                                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="text-xs sm:text-sm text-[#687C8F] flex flex-wrap gap-x-6 gap-y-1">
                            <span>
                              <strong className="text-[#123B60]">Service:</strong> {apt.preferredService}
                            </span>
                            <span className="tabular-nums">
                              <strong className="text-[#123B60]">Preferred Date:</strong> {apt.preferredDate}
                            </span>
                            <span>
                              <strong className="text-[#123B60]">Time:</strong> {apt.preferredTime}
                            </span>
                          </div>

                          {apt.message && (
                            <p className="text-xs sm:text-sm text-[#687C8F] bg-[#F5F8FA] border border-[#DCE7EF] rounded-xl p-3">
                              {apt.message}
                            </p>
                          )}

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              defaultValue={apt.adminNotes}
                              placeholder="Add internal reception note..."
                              onBlur={async (e) => {
                                if (e.target.value === apt.adminNotes) return;
                                await authFetch(`/api/admin/appointments/${apt.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ adminNotes: e.target.value }),
                                });
                                notify('Notes saved');
                              }}
                              className="flex-1 px-3 py-2 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-xs"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* CONTACTS TAB */}
              {activeTab === 'contacts' && (
                <div className="space-y-3">
                  {data.contacts.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#DCE7EF] p-8 text-sm text-[#687C8F] text-center">
                      No contact form submissions yet.
                    </div>
                  ) : (
                    data.contacts.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#123B60]">{c.name}</h3>
                            <p className="text-xs text-[#687C8F] tabular-nums">
                              {c.phone || 'No phone'} · {c.email || 'No email'} ·{' '}
                              {new Date(c.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              value={c.status}
                              onChange={async (e) => {
                                await authFetch(`/api/admin/contacts/${c.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: e.target.value }),
                                });
                                await loadDashboard(token);
                                notify('Contact status updated');
                              }}
                              className="px-3 py-1.5 rounded-lg border border-[#DCE7EF] text-xs font-semibold bg-[#F5F8FA] text-[#152B40]"
                            >
                              <option value="new">New</option>
                              <option value="replied">Replied</option>
                              <option value="archived">Archived</option>
                            </select>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await authFetch(`/api/admin/contacts/${c.id}`, {
                                    method: 'DELETE',
                                  });
                                  await loadDashboard(token);
                                  notify('Contact removed');
                                }}
                                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs font-semibold text-[#1769AA]">{c.subject}</p>
                        <p className="text-sm text-[#687C8F]">{c.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* SERVICES TAB (ADMIN) */}
              {activeTab === 'services' && isAdmin && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await authFetch('/api/admin/services', {
                        method: 'POST',
                        body: JSON.stringify({
                          title: newServiceTitle,
                          category: newServiceCat,
                          shortDescription: newServiceDesc,
                        }),
                      });
                      setNewServiceTitle('');
                      setNewServiceDesc('');
                      await loadDashboard(token);
                      onSiteDataChanged();
                      notify('Service added');
                    }}
                    className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-4"
                  >
                    <h2 className="font-display text-base font-bold text-[#123B60]">
                      Add Dental Service
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={newServiceTitle}
                        onChange={(e) => setNewServiceTitle(e.target.value)}
                        placeholder="Service title"
                        className={fieldClass}
                      />
                      <select
                        value={newServiceCat}
                        onChange={(e) => setNewServiceCat(e.target.value as ServiceCategory)}
                        className={fieldClass}
                      >
                        <option value="Preventive & General">Preventive & General</option>
                        <option value="Restorative">Restorative</option>
                        <option value="Cosmetic & Ortho">Cosmetic & Ortho</option>
                        <option value="Surgical & Pediatric">Surgical & Pediatric</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      required
                      value={newServiceDesc}
                      onChange={(e) => setNewServiceDesc(e.target.value)}
                      placeholder="Short patient-friendly description"
                      className={fieldClass}
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1769AA] text-white text-xs font-semibold hover:bg-[#123B60] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Add Service
                    </button>
                  </form>

                  <div className="space-y-3">
                    {data.services.map((srv) => (
                      <div
                        key={srv.id}
                        className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs text-[#1769AA] font-semibold tabular-nums">
                              {String(srv.sortOrder).padStart(2, '0')}
                            </span>
                            <input
                              type="text"
                              defaultValue={srv.title}
                              onBlur={async (e) => {
                                if (e.target.value === srv.title) return;
                                await authFetch(`/api/admin/services/${srv.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ title: e.target.value }),
                                });
                                onSiteDataChanged();
                                notify('Service updated');
                              }}
                              className="font-display text-sm font-bold text-[#123B60] bg-transparent border-b border-transparent focus:border-[#1769AA]"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/services/${srv.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ active: !srv.active }),
                                });
                                await loadDashboard(token);
                                onSiteDataChanged();
                                notify('Visibility updated');
                              }}
                              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                srv.active
                                  ? 'bg-[#EAF4FB] text-[#1769AA]'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {srv.active ? 'Visible' : 'Hidden'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/services/${srv.id}`, {
                                  method: 'DELETE',
                                });
                                await loadDashboard(token);
                                onSiteDataChanged();
                                notify('Service deleted');
                              }}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          defaultValue={srv.shortDescription}
                          onBlur={async (e) => {
                            if (e.target.value === srv.shortDescription) return;
                            await authFetch(`/api/admin/services/${srv.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ shortDescription: e.target.value }),
                            });
                            onSiteDataChanged();
                            notify('Description saved');
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* GALLERY TAB */}
              {activeTab === 'gallery' && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await authFetch('/api/admin/gallery', {
                        method: 'POST',
                        body: JSON.stringify({
                          title: newGalTitle,
                          category: newGalCat,
                          caption: newGalCaption,
                          imageData: newGalData,
                          imageUrl: newGalUrl,
                          isAuthenticClinicPhoto: newGalAuthentic,
                        }),
                      });
                      setNewGalTitle('');
                      setNewGalCaption('');
                      setNewGalData('');
                      setNewGalUrl('');
                      await loadDashboard(token);
                      onSiteDataChanged();
                      notify('Gallery photo saved');
                    }}
                    className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-4"
                  >
                    <h2 className="font-display text-base font-bold text-[#123B60]">
                      Upload Clinic Photograph
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={newGalTitle}
                        onChange={(e) => setNewGalTitle(e.target.value)}
                        placeholder="Photo title (e.g. Reception Lounge)"
                        className={fieldClass}
                      />
                      <select
                        value={newGalCat}
                        onChange={(e) => setNewGalCat(e.target.value as GalleryCategory)}
                        className={fieldClass}
                      >
                        <option value="Clinic Interiors">Clinic Interiors</option>
                        <option value="Reception Area">Reception Area</option>
                        <option value="Treatment Rooms">Treatment Rooms</option>
                        <option value="Dental Equipment">Dental Equipment</option>
                        <option value="Team">Team</option>
                        <option value="Environment">Environment</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={newGalCaption}
                      onChange={(e) => setNewGalCaption(e.target.value)}
                      placeholder="Short caption (optional)"
                      className={fieldClass}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                      <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#1769AA] bg-[#EAF4FB]/50 text-xs font-semibold text-[#123B60] cursor-pointer">
                        <Upload className="w-4 h-4 text-[#1769AA]" />
                        <span>{newGalData ? 'Image file ready' : 'Choose Image File (PNG/JPG)'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e: ChangeEvent<HTMLInputElement>) => {
                            const file = e.target.files?.[0];
                            if (file) readImageFile(file, setNewGalData);
                          }}
                        />
                      </label>
                      <input
                        type="url"
                        value={newGalUrl}
                        onChange={(e) => setNewGalUrl(e.target.value)}
                        placeholder="Or paste hosted HTTPS image URL"
                        className={fieldClass}
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[#687C8F]">
                      <input
                        type="checkbox"
                        checked={newGalAuthentic}
                        onChange={(e) => setNewGalAuthentic(e.target.checked)}
                      />
                      Confirm this is an authentic photograph of 32 Pearlz Dental World
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1769AA] text-white text-xs font-semibold hover:bg-[#123B60] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Publish to Gallery
                    </button>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.gallery.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white border border-[#DCE7EF] overflow-hidden"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-40 object-cover bg-[#EAF4FB]"
                        />
                        <div className="p-4 flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs text-[#1769AA] font-medium">
                              {item.category}
                              {!item.isAuthenticClinicPhoto ? ' · Preview' : ''}
                            </p>
                            <p className="font-display text-sm font-bold text-[#123B60]">
                              {item.title}
                            </p>
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/gallery/${item.id}`, {
                                  method: 'DELETE',
                                });
                                await loadDashboard(token);
                                onSiteDataChanged();
                                notify('Photo removed');
                              }}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TESTIMONIALS TAB */}
              {activeTab === 'testimonials' && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await authFetch('/api/admin/testimonials', {
                        method: 'POST',
                        body: JSON.stringify({
                          patientName: newTestName,
                          treatment: newTestTreat,
                          quote: newTestQuote,
                          rating: newTestRating,
                          verified: newTestVerified,
                          approved: newTestApproved,
                        }),
                      });
                      setNewTestName('');
                      setNewTestTreat('');
                      setNewTestQuote('');
                      await loadDashboard(token);
                      onSiteDataChanged();
                      notify('Testimonial saved');
                    }}
                    className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-4"
                  >
                    <h2 className="font-display text-base font-bold text-[#123B60]">
                      Add Verified Patient Testimonial
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={newTestName}
                        onChange={(e) => setNewTestName(e.target.value)}
                        placeholder="Patient Name or Initials"
                        className={fieldClass}
                      />
                      <input
                        type="text"
                        value={newTestTreat}
                        onChange={(e) => setNewTestTreat(e.target.value)}
                        placeholder="Treatment (e.g. Root Canal)"
                        className={fieldClass}
                      />
                      <select
                        value={newTestRating}
                        onChange={(e) => setNewTestRating(Number(e.target.value))}
                        className={fieldClass}
                      >
                        <option value={5}>5 Stars</option>
                        <option value={4}>4 Stars</option>
                        <option value={3}>3 Stars</option>
                      </select>
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={newTestQuote}
                      onChange={(e) => setNewTestQuote(e.target.value)}
                      placeholder="Verified patient feedback..."
                      className={fieldClass}
                    />
                    <div className="flex flex-wrap gap-5 text-xs text-[#687C8F]">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={newTestVerified}
                          onChange={(e) => setNewTestVerified(e.target.checked)}
                        />
                        Verified patient visit
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={newTestApproved}
                          onChange={(e) => setNewTestApproved(e.target.checked)}
                        />
                        Approve for public display
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1769AA] text-white text-xs font-semibold hover:bg-[#123B60] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Save Testimonial
                    </button>
                  </form>

                  <div className="space-y-3">
                    {data.testimonials.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="font-display text-sm font-bold text-[#123B60]">
                              {t.patientName} · {t.treatment}
                            </p>
                            <p className="text-xs text-[#1769AA]">
                              {t.verified ? 'Verified' : 'Unverified'} ·{' '}
                              {t.approved ? 'Published' : 'Hidden'}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/testimonials/${t.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ approved: !t.approved }),
                                });
                                await loadDashboard(token);
                                onSiteDataChanged();
                              }}
                              className="px-3 py-1 rounded-lg bg-[#EAF4FB] text-xs font-semibold text-[#1769AA] cursor-pointer"
                            >
                              {t.approved ? 'Unpublish' : 'Publish'}
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await authFetch(`/api/admin/testimonials/${t.id}`, {
                                    method: 'DELETE',
                                  });
                                  await loadDashboard(token);
                                  onSiteDataChanged();
                                }}
                                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-[#687C8F]">&ldquo;{t.quote}&rdquo;</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* DENTIST PROFILE TAB */}
              {activeTab === 'dentist' && isAdmin && dentistDraft && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await authFetch('/api/admin/dentist', {
                      method: 'PUT',
                      body: JSON.stringify({
                        ...dentistDraft,
                        qualifications: qualificationsText
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                        specializations: specializationsText
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }),
                    });
                    await loadDashboard(token);
                    onSiteDataChanged();
                    notify('Dentist profile updated');
                  }}
                  className="rounded-2xl bg-white border border-[#DCE7EF] p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-bold text-[#123B60]">
                    Dentist Profile Settings
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={dentistDraft.name}
                        onChange={(e) =>
                          setDentistDraft({ ...dentistDraft, name: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Designation
                      </label>
                      <input
                        type="text"
                        value={dentistDraft.designation}
                        onChange={(e) =>
                          setDentistDraft({ ...dentistDraft, designation: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#123B60] mb-1">
                      Profile Headline
                    </label>
                    <input
                      type="text"
                      value={dentistDraft.headline}
                      onChange={(e) =>
                        setDentistDraft({ ...dentistDraft, headline: e.target.value })
                      }
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#123B60] mb-1">
                      Biography
                    </label>
                    <textarea
                      rows={3}
                      value={dentistDraft.bio}
                      onChange={(e) =>
                        setDentistDraft({ ...dentistDraft, bio: e.target.value })
                      }
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#123B60] mb-1">
                      Care Philosophy
                    </label>
                    <textarea
                      rows={2}
                      value={dentistDraft.philosophy}
                      onChange={(e) =>
                        setDentistDraft({ ...dentistDraft, philosophy: e.target.value })
                      }
                      className={fieldClass}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Qualifications (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={qualificationsText}
                        onChange={(e) => setQualificationsText(e.target.value)}
                        placeholder="e.g. BDS"
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Specializations (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={specializationsText}
                        onChange={(e) => setSpecializationsText(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Verified Experience Note (optional)
                      </label>
                      <input
                        type="text"
                        value={dentistDraft.experienceNote}
                        onChange={(e) =>
                          setDentistDraft({ ...dentistDraft, experienceNote: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#1769AA] bg-[#EAF4FB]/50 text-xs font-semibold text-[#123B60] cursor-pointer">
                      <Upload className="w-4 h-4 text-[#1769AA]" />
                      <span>Upload Dr. Goldie Bali Portrait</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          readImageFile(file, async (dataUrl) => {
                            await authFetch('/api/admin/dentist', {
                              method: 'PUT',
                              body: JSON.stringify({ portraitData: dataUrl }),
                            });
                            await loadDashboard(token);
                            onSiteDataChanged();
                            notify('Portrait uploaded');
                          });
                        }}
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Save Dentist Profile
                  </button>
                </form>
              )}

              {/* CLINIC INFO TAB */}
              {activeTab === 'clinic' && isAdmin && clinicDraft && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await authFetch('/api/admin/clinic', {
                      method: 'PUT',
                      body: JSON.stringify(clinicDraft),
                    });
                    await loadDashboard(token);
                    onSiteDataChanged();
                    notify('Clinic information saved');
                  }}
                  className="rounded-2xl bg-white border border-[#DCE7EF] p-6 space-y-5"
                >
                  <h2 className="font-display text-lg font-bold text-[#123B60]">
                    Clinic Information & Opening Hours
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Clinic Name
                      </label>
                      <input
                        type="text"
                        value={clinicDraft.name}
                        onChange={(e) =>
                          setClinicDraft({ ...clinicDraft, name: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Phone
                      </label>
                      <input
                        type="text"
                        value={clinicDraft.phone}
                        onChange={(e) =>
                          setClinicDraft({ ...clinicDraft, phone: e.target.value })
                        }
                        className={`${fieldClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        WhatsApp Digits (country code + number)
                      </label>
                      <input
                        type="text"
                        value={clinicDraft.whatsappNumber}
                        onChange={(e) =>
                          setClinicDraft({ ...clinicDraft, whatsappNumber: e.target.value })
                        }
                        className={`${fieldClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Full Address
                      </label>
                      <input
                        type="text"
                        value={clinicDraft.fullAddress}
                        onChange={(e) =>
                          setClinicDraft({ ...clinicDraft, fullAddress: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Latitude
                      </label>
                      <input
                        type="text"
                        value={clinicDraft.latitude}
                        onChange={(e) =>
                          setClinicDraft({ ...clinicDraft, latitude: e.target.value })
                        }
                        placeholder="e.g. 34.0372"
                        className={`${fieldClass} tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Longitude
                      </label>
                      <input
                        type="text"
                        value={clinicDraft.longitude}
                        onChange={(e) =>
                          setClinicDraft({ ...clinicDraft, longitude: e.target.value })
                        }
                        placeholder="e.g. 74.8012"
                        className={`${fieldClass} tabular-nums`}
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#687C8F]">
                    <input
                      type="checkbox"
                      checked={clinicDraft.coordinatesVerified}
                      onChange={(e) =>
                        setClinicDraft({
                          ...clinicDraft,
                          coordinatesVerified: e.target.checked,
                        })
                      }
                    />
                    Publish verified coordinates on contact section
                  </label>

                  <div className="space-y-2 pt-2 border-t border-[#DCE7EF]">
                    <p className="text-xs font-semibold text-[#123B60]">Opening Hours</p>
                    {clinicDraft.openingHours.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={row.day}
                          onChange={(e) => {
                            const updated = [...clinicDraft.openingHours];
                            updated[idx] = { ...row, day: e.target.value };
                            setClinicDraft({ ...clinicDraft, openingHours: updated });
                          }}
                          className={fieldClass}
                        />
                        <input
                          type="text"
                          value={row.hours}
                          onChange={(e) => {
                            const updated = [...clinicDraft.openingHours];
                            updated[idx] = { ...row, hours: e.target.value };
                            setClinicDraft({ ...clinicDraft, openingHours: updated });
                          }}
                          className={fieldClass}
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Save Clinic Info
                  </button>
                </form>
              )}

              {/* SEO & WEBSITE CONTENT TAB */}
              {activeTab === 'seo' && isAdmin && seoDraft && contentDraft && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await authFetch('/api/admin/seo', {
                        method: 'PUT',
                        body: JSON.stringify(seoDraft),
                      });
                      await loadDashboard(token);
                      onSiteDataChanged();
                      notify('SEO settings saved');
                    }}
                    className="rounded-2xl bg-white border border-[#DCE7EF] p-6 space-y-4"
                  >
                    <h2 className="font-display text-lg font-bold text-[#123B60] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#1769AA]" />
                      SEO & OpenGraph Settings
                    </h2>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Meta Title
                      </label>
                      <input
                        type="text"
                        value={seoDraft.metaTitle}
                        onChange={(e) =>
                          setSeoDraft({ ...seoDraft, metaTitle: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Meta Description
                      </label>
                      <textarea
                        rows={2}
                        value={seoDraft.metaDescription}
                        onChange={(e) =>
                          setSeoDraft({ ...seoDraft, metaDescription: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Keywords
                      </label>
                      <input
                        type="text"
                        value={seoDraft.keywords}
                        onChange={(e) =>
                          setSeoDraft({ ...seoDraft, keywords: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] cursor-pointer"
                    >
                      Save SEO Settings
                    </button>
                  </form>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await authFetch('/api/admin/content', {
                        method: 'PUT',
                        body: JSON.stringify(contentDraft),
                      });
                      await loadDashboard(token);
                      onSiteDataChanged();
                      notify('Website copy updated');
                    }}
                    className="rounded-2xl bg-white border border-[#DCE7EF] p-6 space-y-4"
                  >
                    <h2 className="font-display text-lg font-bold text-[#123B60] flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#1769AA]" />
                      Website Copy Management
                    </h2>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Hero Headline
                      </label>
                      <input
                        type="text"
                        value={contentDraft.heroHeadline}
                        onChange={(e) =>
                          setContentDraft({ ...contentDraft, heroHeadline: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        Hero Supporting Text
                      </label>
                      <textarea
                        rows={2}
                        value={contentDraft.heroSubheadline}
                        onChange={(e) =>
                          setContentDraft({
                            ...contentDraft,
                            heroSubheadline: e.target.value,
                          })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        About Heading
                      </label>
                      <input
                        type="text"
                        value={contentDraft.aboutHeading}
                        onChange={(e) =>
                          setContentDraft({ ...contentDraft, aboutHeading: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        About Body
                      </label>
                      <textarea
                        rows={3}
                        value={contentDraft.aboutBody}
                        onChange={(e) =>
                          setContentDraft({ ...contentDraft, aboutBody: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        3D Anatomy Section Heading
                      </label>
                      <input
                        type="text"
                        value={contentDraft.anatomyHeading}
                        onChange={(e) =>
                          setContentDraft({ ...contentDraft, anatomyHeading: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#123B60] mb-1">
                        3D Anatomy Subheading
                      </label>
                      <textarea
                        rows={2}
                        value={contentDraft.anatomySubheading}
                        onChange={(e) =>
                          setContentDraft({
                            ...contentDraft,
                            anatomySubheading: e.target.value,
                          })
                        }
                        className={fieldClass}
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1769AA] text-white text-sm font-semibold hover:bg-[#123B60] cursor-pointer"
                    >
                      Save Website Copy
                    </button>
                  </form>
                </div>
              )}

              {/* TEAM & ROLES TAB (ADMIN ONLY) */}
              {activeTab === 'users' && isAdmin && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await authFetch('/api/admin/users', {
                        method: 'POST',
                        body: JSON.stringify({
                          name: newUserName,
                          email: newUserEmail,
                          password: newUserPass,
                          role: newUserRole,
                        }),
                      });
                      setNewUserName('');
                      setNewUserEmail('');
                      setNewUserPass('');
                      await loadDashboard(token);
                      notify('Team account created');
                    }}
                    className="rounded-2xl bg-white border border-[#DCE7EF] p-6 space-y-4"
                  >
                    <h2 className="font-display text-base font-bold text-[#123B60] flex items-center gap-2">
                      <Shield className="w-4 h-4 text-[#1769AA]" />
                      Add Team Member (Role-Based Access)
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        placeholder="Full name"
                        className={fieldClass}
                      />
                      <input
                        type="email"
                        required
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        placeholder="Email address"
                        className={fieldClass}
                      />
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newUserPass}
                        onChange={(e) => setNewUserPass(e.target.value)}
                        placeholder="Password (min 8 chars)"
                        className={fieldClass}
                      />
                      <select
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                        className={fieldClass}
                      >
                        <option value="staff">Staff (Inquiries & Content)</option>
                        <option value="admin">Admin (Full Access)</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1769AA] text-white text-xs font-semibold hover:bg-[#123B60] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Create Team Account
                    </button>
                  </form>

                  <div className="space-y-2">
                    {data.users.map((u) => (
                      <div
                        key={u.id}
                        className="rounded-2xl bg-white border border-[#DCE7EF] p-4 flex items-center justify-between"
                      >
                        <div>
                          <p className="font-display text-sm font-bold text-[#123B60]">{u.name}</p>
                          <p className="text-xs text-[#687C8F]">
                            {u.email} · Role: {u.role.toUpperCase()}
                          </p>
                        </div>
                        {u.id !== currentUser.id && (
                          <button
                            type="button"
                            onClick={async () => {
                              await authFetch(`/api/admin/users/${u.id}`, {
                                method: 'DELETE',
                              });
                              await loadDashboard(token);
                              notify('User removed');
                            }}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* LEAD DETAILS MODAL / DRAWER */}
      {selectedLead && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lead-detail-title"
          className="fixed inset-0 z-50 bg-[#123B60]/50 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedLead(null)}
        >
          <div
            className="w-full max-w-2xl bg-white h-full overflow-y-auto border-l border-[#DCE7EF] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="px-6 py-5 bg-[#123B60] text-white flex items-start justify-between gap-4 sticky top-0 z-10">
              <div className="space-y-1">
                <p className="text-xs text-[#EAF4FB] font-medium">
                  Lead Record · {selectedLead.source}
                </p>
                <h2 id="lead-detail-title" className="font-display text-xl font-bold">
                  {selectedLead.patientName}
                </h2>
                <p className="text-xs text-white/80 tabular-nums">
                  {selectedLead.phone}
                  {selectedLead.email ? ` · ${selectedLead.email}` : ''} · Logged{' '}
                  {new Date(selectedLead.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                aria-label="Close lead details"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Quick Actions & Status Update */}
              <div className="rounded-2xl bg-[#F5F8FA] border border-[#DCE7EF] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${selectedLead.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1769AA] text-white text-xs font-semibold hover:bg-[#123B60] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call Patient
                  </a>
                  <a
                    href={`https://wa.me/${selectedLead.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DCE7EF] text-xs font-semibold text-[#152B40] hover:border-[#1769AA] hover:text-[#1769AA] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#1769AA]" />
                    Open WhatsApp
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="lead-status-select" className="text-xs font-semibold text-[#687C8F]">
                    Status:
                  </label>
                  <select
                    id="lead-status-select"
                    value={selectedLead.status}
                    onChange={(e) =>
                      handleUpdateLeadStatus(selectedLead.id, e.target.value as LeadStatus)
                    }
                    className="px-3 py-2 rounded-xl bg-white border border-[#DCE7EF] text-xs font-semibold text-[#123B60]"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="converted">Converted</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              {/* Inquiry & Appointment Details */}
              <div className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#123B60]">
                  Inquiry & Appointment Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div className="p-3 rounded-xl bg-[#F5F8FA]">
                    <p className="text-[#687C8F] text-xs">Interested Service</p>
                    <p className="font-semibold text-[#123B60] mt-0.5">{selectedLead.service}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F8FA]">
                    <p className="text-[#687C8F] text-xs">Preferred Date & Time</p>
                    <p className="font-semibold text-[#123B60] mt-0.5 tabular-nums">
                      {selectedLead.preferredDate || selectedLead.preferredTime
                        ? `${selectedLead.preferredDate || 'Flexible'}${
                            selectedLead.preferredTime ? ` · ${selectedLead.preferredTime}` : ''
                          }`
                        : 'To be coordinated via callback'}
                    </p>
                  </div>
                </div>
                {selectedLead.message && (
                  <div className="p-3.5 rounded-xl bg-[#EAF4FB]/55 border border-[#DCE7EF] text-xs sm:text-sm text-[#152B40] leading-relaxed whitespace-pre-line">
                    {selectedLead.message}
                  </div>
                )}
              </div>

              {/* Full Chatbot Conversation Transcript */}
              <div className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#123B60]">
                    Chatbot Conversation Transcript
                  </h3>
                  {selectedLeadConv && (
                    <span className="text-[11px] font-mono text-[#687C8F] tabular-nums">
                      {selectedLeadConv.messages.length} messages
                    </span>
                  )}
                </div>

                {loadingLeadDetails ? (
                  <p className="text-xs text-[#687C8F]">Loading full transcript...</p>
                ) : selectedLeadConv && selectedLeadConv.messages.length > 0 ? (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto p-3 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF]">
                    {selectedLeadConv.messages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`flex flex-col ${
                          m.role === 'user' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-line ${
                            m.role === 'user'
                              ? 'bg-[#1769AA] text-white'
                              : 'bg-white border border-[#DCE7EF] text-[#152B40]'
                          }`}
                        >
                          {m.text}
                        </div>
                        <span className="mt-1 text-[10px] text-[#687C8F] tabular-nums">
                          {m.role === 'user' ? 'Patient' : 'AI Receptionist'} ·{' '}
                          {new Date(m.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#687C8F]">
                    No full multi-turn chat transcript is linked to this lead record.
                  </p>
                )}
              </div>

              {/* Internal Notes CRM Section */}
              <div className="rounded-2xl bg-white border border-[#DCE7EF] p-5 space-y-4">
                <h3 className="font-display text-sm font-bold text-[#123B60]">
                  Internal Team Notes
                </h3>

                <form onSubmit={handleAddLeadNote} className="flex gap-2">
                  <input
                    type="text"
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Record callback outcome, follow-up reminder, or slot confirmed..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] text-xs sm:text-sm text-[#152B40] focus:border-[#1769AA] focus:bg-white"
                  />
                  <button
                    type="submit"
                    disabled={savingNote || !newNoteText.trim()}
                    className="px-4 py-2.5 rounded-xl bg-[#1769AA] text-white text-xs font-semibold hover:bg-[#123B60] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                  >
                    {savingNote ? 'Saving...' : 'Add Note'}
                  </button>
                </form>

                {selectedLeadNotes.length === 0 ? (
                  <p className="text-xs text-[#687C8F]">
                    No internal follow-up notes added yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedLeadNotes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl bg-[#F5F8FA] border border-[#DCE7EF] p-3 space-y-1"
                      >
                        <p className="text-xs sm:text-sm text-[#152B40]">{n.note}</p>
                        <p className="text-[11px] text-[#687C8F] tabular-nums">
                          {n.createdBy} · {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
