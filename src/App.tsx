import { useEffect, useMemo, useState } from 'react';
import { api, auth, invitesClient } from './lib/platform';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  Download,
  FileText,
  HeartHandshake,
  LayoutDashboard,
  Mail,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  ShieldCheck,
  Settings,
  Pencil,
  Trash2,
  Users,
  UserRoundPlus,
  X,
  Droplets,
  Shirt,
  Pill,
  HandHeart,
  Truck,
  Home,
  Utensils,
  Sparkles,
} from 'lucide-react';
import { RefreshCw } from 'lucide-react';
import * as React from 'react';

type Beneficiary = {
  id: string;
  fullName: string;
  gender?: string;
  age?: string;
  photoPath?: string;
  photoUrl?: string;
  phone?: string;
  address?: string;
  dob?: string;
  maritalStatus?: string;
  nationality?: string;
  stateOfOrigin?: string;
  lga?: string;
  residence?: string;
  nextOfKin?: string;
  nextOfKinPhone?: string;
  bankAccountName?: string;
  bankName?: string;
  bankAccountNumber?: string;
  action?: string;
  paymentStatus?: 'Settled' | 'Pending';
  comment?: string;
  healthConditions?: string;
  medications?: string;
  disability?: string;
  medicalSupervision?: string;
  livingAlone?: string;
  livelihood?: string;
  financiallyDependent?: string;
  supportProvider?: string;
  cleanWater?: string;
  electricity?: string;
  foodAccess?: string;
  transportation?: string;
  needs?: string[];
  otherNeed?: string;
  createdAt?: string;
};
type Distribution = {
  id: string;
  beneficiaryId: string;
  beneficiaryName: string;
  item: string;
  quantity: string;
  date: string;
  priority: string;
  distributedBy?: string;
  verifiedBy?: string;
  remarks?: string;
};

const money = (n: number) => new Intl.NumberFormat('en-NG').format(n);
const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};
const monthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const needOptions = [
  'Healthcare',
  'Food supplies',
  'Clothing',
  'Shelter / Housing',
  'Companionship / Visitation',
  'Financial assistance',
  'Mobility aids',
  'Hygiene items',
];

function exportRowsToCsv(filename: string, rows: Record<string, any>[]) {
  if (!rows.length) {
    window.alert('There are no records to export.');
    return;
  }
  const columns = Object.keys(rows[0]);
  const csv = [
    columns.join(','),
    ...rows.map(row =>
      columns
        .map(key => {
          const raw = row[key];
          let value = Array.isArray(raw) ? raw.join('; ') : String(raw ?? '');
          const firstCharacter = value.trimStart().charAt(0);
          if (['=', '+', '-', '@', String.fromCharCode(9), String.fromCharCode(13)].includes(firstCharacter)) value = "'" + value;
          return '"' + value.replace(/"/g, '""') + '"';
        })
        .join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportRowsToPdf(title: string, rows: Record<string, any>[]) {
  if (!rows.length) {
    window.alert('There are no records to export.');
    return;
  }
  const escapeHtml = (value: unknown) => String(Array.isArray(value) ? value.join(', ') : value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;').replace(/'/g, '&#39;');
  const columns = Object.keys(rows[0]);
  const popup = window.open('', '_blank');
  if (!popup) {
    window.alert('Please allow pop-ups to export this PDF.');
    return;
  }
  popup.document.open();
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
    @page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}html,body{width:100%;font-family:Arial,sans-serif;color:#263629;margin:0;padding:0}.report-brand{display:flex;align-items:center;gap:10px;margin-bottom:13px;padding-bottom:10px;border-bottom:2px solid #e6ece1}.report-logo{width:42px;height:42px;display:grid;place-items:center;border-radius:50%;background:#813c37;color:#fff;flex:none}.report-brand strong{display:block;color:#294b32;font-size:11px;letter-spacing:1.1px}.report-brand small{display:block;color:#687568;font-size:9px;margin-top:3px}h1{font-size:22px;margin:0 0 6px;color:#294b32}p{color:#687568;font-size:11px;margin:0 0 16px}
    table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:8px}th{background:#eaf0e4;color:#34543a;text-align:left;font-size:8px}th,td{border:1px solid #dce3d7;padding:5px;vertical-align:top;overflow-wrap:anywhere;word-break:break-word}
    thead{display:table-header-group}tbody tr{break-inside:avoid;page-break-inside:avoid}tbody tr:nth-child(even){background:#fafbf7}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.report-brand{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  </style></head><body><header class="report-brand"><div class="report-logo"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/><path d="M7.5 12.5h2l1.2-2.2 2.1 4 1.2-1.8h2.5"/></svg></div><div><strong>TIMI PRECIOUS FOUNDATION</strong><small>FOUNDATION HUB · ADO EKITI, NIGERIA</small></div></header><h1>${escapeHtml(title)}</h1><p>Generated ${new Date().toLocaleString('en-GB')} · ${rows.length} records</p><table><thead><tr>${columns.map(key => `<th>${escapeHtml(key.replace(/([A-Z])/g, ' $1'))}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${columns.map(key => `<td>${escapeHtml(row[key])}</td>`).join('')}</tr>`).join('')}</tbody></table><script>window.onload=()=>{window.focus();window.print();};</script></body></html>`);
  popup.document.close();
}

function App() {
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const pageNames = ['Overview', 'Beneficiaries', 'Distributions', 'Needs assessment', 'Reports', 'Team access', 'Approvals'];
  const [page, setPage] = useState(() => {
    const slug = window.location.hash.replace(/^#\/?/, '').toLowerCase();
    return pageNames.find(name => name.toLowerCase().replace(/\s+/g, '-') === slug) || 'Overview';
  });
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');
  const [beneficiaryCursor, setBeneficiaryCursor] = useState<string | null>(null);
  const [distributionCursor, setDistributionCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [distributionSearch, setDistributionSearch] = useState('');
  const [distributionPriorityFilter, setDistributionPriorityFilter] = useState('All');
  const [distributionItemFilter, setDistributionItemFilter] = useState('All');
  const [distributionFromDate, setDistributionFromDate] = useState('');
  const [distributionToDate, setDistributionToDate] = useState('');
  const [selectedDistribution, setSelectedDistribution] = useState<Distribution | null>(null);
  const [editingDistributionId, setEditingDistributionId] = useState<string | null>(null);
  const [selectedNeedCategory, setSelectedNeedCategory] = useState<string | null>(null);
  const [showBeneficiary, setShowBeneficiary] = useState(false);
  const [showDistribution, setShowDistribution] = useState(false);
  const [selected, setSelected] = useState<Beneficiary | null>(null);
  const [editingBeneficiaryId, setEditingBeneficiaryId] = useState<string | null>(null);
  const [photoUpload, setPhotoUpload] = useState<{ data: string; contentType: string } | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeGreeting, setTimeGreeting] = useState(getTimeGreeting);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [reportEmailMessage, setReportEmailMessage] = useState('');
  const [adminMode, setAdminMode] = useState(false);
  const [publicSummary, setPublicSummary] = useState<any>(null);
  const [publicLoading, setPublicLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<any>(null);
  const [showAccountProfile, setShowAccountProfile] = useState(false);
  const [currentRole, setCurrentRole] = useState<string | null>(null);
  const [authView, setAuthView] = useState<'login' | 'register' | 'join'>(() => window.location.hash.toLowerCase().includes('register') ? 'register' : 'login');
  const [pendingInviteCode, setPendingInviteCode] = useState('');
  const [pendingInviteEmail, setPendingInviteEmail] = useState('');
  const [authError, setAuthError] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [setupCode, setSetupCode] = useState('');
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [approvalRequests, setApprovalRequests] = useState<any[]>([]);
  const [approvalBusy, setApprovalBusy] = useState(false);
  const [approvalRefreshing, setApprovalRefreshing] = useState(false);
  const [approvalMessage, setApprovalMessage] = useState('');
  const [approvalSearch, setApprovalSearch] = useState('');
  const [approvalStatusFilter, setApprovalStatusFilter] = useState('All');
  const [approvalTypeFilter, setApprovalTypeFilter] = useState('All');
  const [approvalActionFilter, setApprovalActionFilter] = useState('All');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('staff');
  const [inviteMessage, setInviteMessage] = useState('');
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamRefreshing, setTeamRefreshing] = useState(false);
  const [teamRefreshMessage, setTeamRefreshMessage] = useState('');
  const [editingTeamMember, setEditingTeamMember] = useState<any>(null);
  const [editingTeamRole, setEditingTeamRole] = useState('staff');
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [printBusy, setPrintBusy] = useState(false);
  const [form, setForm] = useState<Record<string, any>>({});
  const [distForm, setDistForm] = useState<Record<string, any>>({
    priority: 'Medium',
    date: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    let active = true;
    setPublicLoading(true);
    api.get('/api/public-dashboard')
      .then(result => { if (active) setPublicSummary(result.data); })
      .catch(() => { if (active) setPublicSummary(null); })
      .finally(() => { if (active) setPublicLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const refreshGreeting = () => setTimeGreeting(getTimeGreeting());
    const interval = window.setInterval(refreshGreeting, 60_000);
    window.addEventListener('focus', refreshGreeting);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshGreeting);
    };
  }, []);

  async function loadDemoData() {
    if (!window.confirm('Load 10 fictional demo beneficiaries and 14 sample distribution records? Each profile contains different sample details. This is available only in an empty workspace.')) return;
    setSeedingDemo(true); setError('');
    try { const result = await api.post('/api/demo-seed', {}); await loadData(); window.alert(`Loaded ${result.data.beneficiaries} demo beneficiaries and ${result.data.distributions} sample distributions.`); }
    catch(e:any) { setError(e?.response?.data?.error || 'Unable to load demo records.'); }
    finally { setSeedingDemo(false); }
  }

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const result = await api.get('/api/data');
      const photoUrls = result.data.beneficiaryPhotos || {};
      setBeneficiaries(
        (Array.isArray(result.data.beneficiaries) ? result.data.beneficiaries : [])
          .filter((item: any) => item && typeof item === 'object')
          .map((item: any) => ({ ...item, photoUrl: item.photoPath ? photoUrls[item.photoPath] || null : null }))
      );
      setDistributions(
        (Array.isArray(result.data.distributions) ? result.data.distributions : [])
          .filter((item: any) => item && typeof item === 'object')
      );
      setBeneficiaryCursor(result.data.beneficiaryNextToken || null);
      setDistributionCursor(result.data.distributionNextToken || null);
    } catch (e: any) {
      setError(
        e?.response?.data?.error ||
          e?.message ||
          'Could not load foundation records. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadTeam(manualRefresh = false) {
    if (manualRefresh) { setTeamRefreshing(true); setTeamRefreshMessage(''); }
    try {
      // Bust browser/intermediary caches so the directory always reflects the latest team state.
      const result = await api.get('/api/team?refresh=' + Date.now());
      const members = Array.isArray(result.data?.members) ? result.data.members : [];
      setTeamMembers(members);
      setSelectedRecipients(current => current.filter(id => members.some((member: any) => member.userId === id)));
      if (manualRefresh) setTeamRefreshMessage('Team directory refreshed successfully.');
    } catch (e: any) {
      const message = e?.response?.data?.error || e?.message || 'Unable to load the foundation team. Please try again.';
      if (manualRefresh) setTeamRefreshMessage(message);
      else setError(message);
    } finally {
      if (manualRefresh) setTeamRefreshing(false);
    }
  }

  async function loadApprovals() {
    if (!['owner', 'admin'].includes(currentRole || '')) return;
    setApprovalRefreshing(true);
    try {
      // A unique query string prevents stale intermediary/browser responses on manual refresh.
      const result = await api.get('/api/approvals?refresh=' + Date.now());
      const freshRequests = Array.isArray(result.data?.requests) ? result.data.requests : [];
      setApprovalRequests(freshRequests);
      setApprovalMessage('Approval requests refreshed just now.');
    } catch (e: any) {
      setApprovalMessage(e?.response?.data?.error || 'Unable to refresh change requests. Please try again.');
    } finally {
      setApprovalRefreshing(false);
    }
  }

  async function decideApproval(request: any, decision: 'approve' | 'reject') {
    const label = request.entityType === 'beneficiary' ? 'beneficiary' : 'distribution';
    if (!window.confirm((decision === 'approve' ? 'Approve and apply this ' : 'Reject this proposed ') + label + ' change?')) return;
    setApprovalBusy(true);
    setApprovalMessage('');
    try {
      await api.post('/api/approvals/' + encodeURIComponent(request.id) + '/decision', { decision });
      setApprovalMessage(decision === 'approve' ? 'Change approved and applied.' : 'Change request rejected. The original record remains unchanged.');
      await Promise.all([loadApprovals(), loadData()]);
    } catch (e: any) {
      setApprovalMessage(e?.response?.data?.error || 'Unable to process this change request.');
      await loadApprovals();
    } finally {
      setApprovalBusy(false);
    }
  }

  async function beginSignIn(e?: React.FormEvent) {
    e?.preventDefault();
    setAuthError('');
    try {
      if (authView === 'register') {
        await auth.signUp(authEmail.trim(), authPassword, authFullName.trim());
        setAuthError('Registration submitted. If email confirmation is enabled, verify your email, then sign in.');
      } else {
        const result = await auth.signInWithPassword(authEmail.trim(), authPassword);
        const user = result.user;
        setAuthUser(user ? {userId:user.id,email:user.email,name:user.user_metadata?.full_name || user.email} : null);
        const me = await api.get('/api/me');
        const role = me.data?.role || null;
        setCurrentRole(role);
        if (role) { setShowAccountProfile(true); sessionStorage.removeItem('foundation-profile-seen'); await loadData(); if (['owner','admin'].includes(role)) await loadTeam(); }
      }
    } catch (e: any) { setAuthError(e?.response?.data?.error || e?.message || 'Authentication could not be completed. Please try again.'); }
  }
  async function claimWorkspaceOwner() {
    setAuthError('');
    try {
      await api.post('/api/setup/claim', {code:setupCode});
      const me=await api.get('/api/me'); setCurrentRole(me.data?.role || null);
      if(me.data?.role){setShowAccountProfile(true);await loadData();await loadTeam();}
    } catch(e:any){setAuthError(e?.response?.data?.error || e?.message || 'Workspace setup failed.');}
  }

  async function signOut() {
    sessionStorage.removeItem('foundation-profile-seen');
    await auth.signOut();
    setAuthUser(null); setCurrentRole(null); setBeneficiaries([]); setDistributions([]); setTeamMembers([]);
    setAuthView('login'); window.location.hash = '#login';
  }

  async function saveTeamMemberRole() {
    if (!editingTeamMember) return;
    setTeamBusy(true);
    setInviteMessage('');
    try {
      await api.put('/api/team/' + encodeURIComponent(editingTeamMember.userId), { role: editingTeamRole });
      setInviteMessage('Updated ' + (editingTeamMember.name || editingTeamMember.email) + ' to ' + (editingTeamRole === 'admin' ? 'Administrator' : 'Staff') + '.');
      setEditingTeamMember(null);
      await loadTeam();
    } catch (e: any) {
      setInviteMessage(e?.response?.data?.error || 'Unable to update this team member.');
    } finally {
      setTeamBusy(false);
    }
  }

  async function removeTeamMember(member: any) {
    const label = member.name || member.email || 'this team member';
    if (!window.confirm('Remove ' + label + ' from the foundation team? They will immediately lose workspace access. Their beneficiary and distribution records will remain unchanged.')) return;
    setTeamBusy(true);
    setInviteMessage('');
    try {
      await api.delete('/api/team/' + encodeURIComponent(member.userId));
      setInviteMessage(label + ' has been removed from the foundation team.');
      setEditingTeamMember(null);
      await loadTeam();
    } catch (e: any) {
      setInviteMessage(e?.response?.data?.error || 'Unable to remove this team member.');
    } finally {
      setTeamBusy(false);
    }
  }

  async function inviteTeamMember(e: React.FormEvent) {
    e.preventDefault();
    setTeamBusy(true); setInviteMessage('');
    try {
      const result = await api.post('/api/team/invite', { email: inviteEmail.trim(), role: inviteRole });
      setInviteMessage(result.data?.emailed ? 'Invitation sent to ' + result.data.email + '. They must sign in with that email and accept the invitation to activate access.' : 'Invitation created. Share this join link with ' + result.data.email + ': ' + (result.data.joinUrl || ''));
      setInviteEmail(''); await loadTeam();
    } catch (e: any) { setInviteMessage(e?.response?.data?.error || 'Unable to send the invitation.'); }
    finally { setTeamBusy(false); }
  }

  async function acceptTeamInvite() {
    setTeamBusy(true); setAuthError('');
    try {
      await api.post('/api/team/join', { code: pendingInviteCode });
      invitesClient.clearPendingCode(); setPendingInviteCode('');
      const me = await api.get('/api/me'); setCurrentRole(me.data?.role || null); setAuthView('login');
      if (me.data?.role) { setShowAccountProfile(true); sessionStorage.removeItem('foundation-profile-seen'); await loadData(); if (['owner','admin'].includes(me.data.role)) await loadTeam(); }
    } catch (e: any) {
      const inviteError = String(e?.response?.data?.error || e?.message || '');
      if (inviteError.includes('invite_not_allowed')) {
        // Keep the pending invite code, but clear the wrong account so the recipient can sign in.
        await signOut();
        setAuthError('This invitation belongs to a different email address. You have been signed out. Sign in with the email address that received the invitation. If your provider remembers the previous account, choose “Use another account”. Your invitation is saved and will reopen automatically.');
      } else {
        setAuthError(inviteError || 'This invitation could not be accepted. Please try again or contact the administrator.');
      }
    }
    finally { setTeamBusy(false); }
  }

  async function emailReport(recipients: string[]) {
    if (!recipients.length) { setReportEmailMessage('Select at least one team member first.'); return; }
    setSendingReport(true); setReportEmailMessage('');
    try {
      const result = await api.post('/api/reports/email', { recipients });
      setReportEmailMessage(result.data?.sent + ' report email(s) accepted for delivery.' + (result.data?.failed ? ' ' + result.data.failed + ' could not be sent.' : ''));
    } catch (e: any) { setReportEmailMessage(e?.response?.data?.error || 'Unable to send the report email. Please try again.'); }
    finally { setSendingReport(false); }
  }

  async function printFoundationReport() {
    const popup = window.open('', '_blank');
    if (!popup) { window.alert('Please allow pop-ups to save the report as PDF.'); return; }
    setPrintBusy(true);
    popup.document.write('<!doctype html><title>Preparing foundation report</title><p style="font:16px sans-serif;padding:30px">Preparing your complete report…</p>');
    const escapeHtml = (value: unknown) => String(value ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&#39;');
    try {
      const response = await api.get('/api/reports/summary');
      const report = response.data;
      const kpis = [
        ['Total beneficiaries',report.totalBeneficiaries],['Total distributions',report.totalDistributions],['Female beneficiaries',report.female],['Male beneficiaries',report.male],['Living alone',report.livingAlone],['Settled payments',report.settled],['Pending payments',report.pending],['Other gender / unspecified',report.otherGender],
      ];
      const table = (headers: string[], rows: any[][]) => '<table><thead><tr>' + headers.map(value => '<th>' + escapeHtml(value) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(value => '<td>' + escapeHtml(value) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
      const html = '<!doctype html><html><head><meta charset="utf-8"><title>Foundation annual report</title><style>@page{size:A4 portrait;margin:14mm}*{box-sizing:border-box}body{font:11px/1.45 Arial,sans-serif;color:#29382b;margin:0}header{border-bottom:3px solid #477b4b;padding:0 0 14px;margin-bottom:18px}h1{font-size:24px;margin:0 0 5px;color:#294b32}h2{font-size:15px;margin:22px 0 9px;color:#315c38}p{margin:4px 0;color:#657163}.meta{font-size:10px}.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.kpi{border:1px solid #dfe7da;border-radius:7px;padding:10px;background:#f7faf4;break-inside:avoid}.kpi strong{display:block;font-size:20px;color:#315c38}.kpi span{font-size:9px;color:#657163}table{width:100%;border-collapse:collapse;font-size:10px}thead{display:table-header-group}th{background:#e8f0e3;color:#315c38;text-align:left}th,td{border:1px solid #dce4d7;padding:7px;vertical-align:top}tr{break-inside:avoid}tbody tr:nth-child(even){background:#fafbf7}.section{break-inside:avoid;margin-top:14px}.footer{border-top:1px solid #dce4d7;margin-top:24px;padding-top:9px;font-size:9px;color:#788477}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><header><h1>Timi Precious Foundation Hub</h1><p>Foundation activity and beneficiary support report</p><p class="meta">Generated: ' + escapeHtml(new Date(report.generatedAt).toLocaleString('en-GB')) + ' · Reporting year: ' + escapeHtml(report.year) + '</p></header><div class="kpis">' + kpis.map(item => '<div class="kpi"><strong>' + escapeHtml(item[1]) + '</strong><span>' + escapeHtml(item[0]) + '</span></div>').join('') + '</div><section class="section"><h2>Monthly distribution activity · ' + escapeHtml(report.year) + '</h2>' + table(['Month','Distributions'],report.monthly.map((item:any)=>[item.month,item.count])) + '</section><section class="section"><h2>Distribution priority</h2>' + table(['Priority','Records'],report.priority.map((item:any)=>[item.name,item.count])) + '</section><section class="section"><h2>Identified support needs</h2>' + table(['Support need','Beneficiaries'],report.needs.map((item:any)=>[item.name,item.count])) + '</section><div class="footer">Timi Precious Foundation Hub · Ado Ekiti, Nigeria · Figures are based on all saved records in the workspace. Personal and bank details are excluded.</div><script>window.onload=()=>{window.focus();window.print();};</script></body></html>';
      popup.document.open(); popup.document.write(html); popup.document.close();
    } catch (e: any) { popup.close(); setError(e?.response?.data?.error || 'Unable to prepare the complete PDF report.'); }
    finally { setPrintBusy(false); }
  }

  async function loadMoreRecords(target: 'beneficiaries' | 'distributions') {
    if (target === 'beneficiaries' ? !beneficiaryCursor : !distributionCursor) return;
    setLoadingMore(true);
    setError('');
    try {
      const result = await api.get('/api/data', { params: {
        beneficiaryCursor: target === 'beneficiaries' ? beneficiaryCursor || undefined : undefined,
        distributionCursor: target === 'distributions' ? distributionCursor || undefined : undefined,
        beneficiaryDone: target === 'distributions' ? 'true' : undefined,
        distributionDone: target === 'beneficiaries' ? 'true' : undefined,
      }});
      const photoUrls = result.data.beneficiaryPhotos || {};
      if (target === 'beneficiaries') {
        const nextBeneficiaries = (Array.isArray(result.data.beneficiaries) ? result.data.beneficiaries : [])
          .filter((item: any) => item && typeof item === 'object')
          .map((item: any) => ({ ...item, photoUrl: item.photoPath ? photoUrls[item.photoPath] || null : null }));
        setBeneficiaries(current => [...current, ...nextBeneficiaries]);
        setBeneficiaryCursor(result.data.beneficiaryNextToken || null);
      } else {
        const nextDistributions = (Array.isArray(result.data.distributions) ? result.data.distributions : [])
          .filter((item: any) => item && typeof item === 'object');
        setDistributions(current => [...current, ...nextDistributions]);
        setDistributionCursor(result.data.distributionNextToken || null);
      }
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || 'Could not load the next records. Please retry.');
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const user = await auth.getUser();
        if (!active) return;
        const code = invitesClient.getPendingCode();
        let invitedEmail = '';
        if (code) {
          setPendingInviteCode(code);
          setAuthView(user ? 'join' : 'login');
          try {
            const invite = await api.get('/api/team/invites/' + encodeURIComponent(code));
            invitedEmail = String(invite.data?.email || '').trim().toLowerCase();
            if (active) setPendingInviteEmail(invitedEmail);
          } catch (inviteLookupError: any) {
            if (active) setAuthError(inviteLookupError?.response?.data?.error || 'Could not verify the invited email. Ask the administrator to resend this invitation.');
          }
        }
        if (!active) return;
        // Never let the inviter's already-open session accept or appear as the invite recipient.
        if (user && invitedEmail && String(user.email || '').trim().toLowerCase() !== invitedEmail) {
          await auth.signOut();
          if (!active) return;
          sessionStorage.removeItem('foundation-profile-seen');
          setAuthUser(null);
          setCurrentRole(null);
          setShowAccountProfile(false);
          setAuthView('login');
          setAuthError('This invitation was sent to ' + invitedEmail + '. The other account has been signed out. Continue with secure sign-in and choose “Use another account” to sign in as ' + invitedEmail + '.');
          return;
        }
        setAuthUser(user);
        setShowAccountProfile(Boolean(user) && !code && !sessionStorage.getItem('foundation-profile-seen'));
        if (!user) return;
        if (code) return;
        const me = await api.get('/api/me');
        if (!active) return;
        const role = me.data?.role || null; setCurrentRole(role);
        if (role) { await loadData(); if (['owner','admin'].includes(role)) await loadTeam(); }
      } catch (e: any) { if (active) setAuthError(e?.response?.data?.error || e?.message || 'Unable to verify your account. Please retry.'); }
      finally { if (active) setAuthLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (authUser && currentRole && (page === 'Team access' || page === 'Reports')) loadTeam();
    if (authUser && ['owner','admin'].includes(currentRole || '') && page === 'Approvals') loadApprovals();
  }, [page, authUser, currentRole]);

  useEffect(() => {
    if (!authUser || !currentRole) return;
    let active = true;
    const sendPresence = async () => {
      try {
        await api.post('/api/team/presence', {});
        if (active && page === 'Team access') await loadTeam();
      } catch (err) {
        console.warn('Could not refresh team online status', err);
      }
    };
    sendPresence();
    const heartbeat = window.setInterval(sendPresence, 45000);
    const refreshOnFocus = () => sendPresence();
    window.addEventListener('focus', refreshOnFocus);
    return () => {
      active = false;
      window.clearInterval(heartbeat);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, [authUser, currentRole, page]);

  // Preserve the selected workspace section across refreshes and browser navigation.
  useEffect(() => {
    const slug = page.toLowerCase().replace(/\s+/g, '-');
    if (authUser && currentRole && window.location.hash !== `#${slug}`) window.history.replaceState(null, '', `#${slug}`);
  }, [page, authUser, currentRole]);
  useEffect(() => {
    const restorePage = () => {
      const slug = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      const match = pageNames.find(name => name.toLowerCase().replace(/\s+/g, '-') === slug);
      if (match) setPage(match); else if (!slug) setPage('Overview');
    };
    window.addEventListener('hashchange', restorePage);
    return () => window.removeEventListener('hashchange', restorePage);
  }, []);

  async function saveBeneficiary(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName?.trim()) {
      setError('Please enter the beneficiary full name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      let beneficiaryId = editingBeneficiaryId;
      let submittedForApproval = false;
      if (editingBeneficiaryId) {
        const saved = await api.put(`/api/beneficiaries/${encodeURIComponent(editingBeneficiaryId)}`, form);
        submittedForApproval = Boolean(saved.data?.pendingApproval);
      } else {
        const created = await api.post('/api/beneficiaries', form);
        beneficiaryId = created.data.id;
      }
      if (photoUpload && beneficiaryId) {
        const photoResult = await api.post(`/api/beneficiaries/${encodeURIComponent(beneficiaryId)}/photo`, photoUpload);
        submittedForApproval = submittedForApproval || Boolean(photoResult.data?.pendingApproval);
      }
      if (submittedForApproval) window.alert('Your changes have been submitted. The existing beneficiary record will remain unchanged until an administrator or the workspace owner approves them.');
      setPhotoUpload(null);
      setPhotoPreview(null);
      setShowBeneficiary(false);
      setSelected(null);
      setEditingBeneficiaryId(null);
      setForm({});
      setPhotoUpload(null);
      setPhotoPreview(null);
      await loadData();
      setPage('Beneficiaries');
    } catch (e: any) {
      setError(
        e?.response?.data?.error ||
          'Unable to save beneficiary. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateBeneficiaryStatus(beneficiary: Beneficiary, paymentStatus: 'Settled' | 'Pending') {
    setError('');
    try {
      const result = await api.put(`/api/beneficiaries/${encodeURIComponent(beneficiary.id)}`, {
        ...beneficiary,
        paymentStatus,
      });
      if (result.data?.pendingApproval) {
        window.alert('Your payment-status change has been submitted for approval. The current status will remain in place until an administrator or the workspace owner approves it.');
        return;
      }
      setBeneficiaries(current => current.map(item =>
        item.id === beneficiary.id ? { ...item, paymentStatus } : item
      ));
      setSelected(current => current?.id === beneficiary.id ? { ...current, paymentStatus } : current);
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Unable to update beneficiary status. Please try again.');
      await loadData();
    }
  }

  async function deleteBeneficiary() {
    if (!selected) return;
    const confirmed = window.confirm(`Delete ${selected.fullName}'s beneficiary profile? This cannot be undone. Existing distribution history will be retained.`);
    if (!confirmed) return;
    setSaving(true);
    setError('');
    try {
      const result = await api.delete(`/api/beneficiaries/${encodeURIComponent(selected.id)}`);
      setSelected(null);
      if (result.data?.pendingApproval) {
        window.alert('Your deletion request has been submitted. The beneficiary record remains available until an administrator or the workspace owner approves it.');
        return;
      }
      await loadData();
      setPage('Beneficiaries');
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Unable to delete beneficiary. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function beginBeneficiaryEdit(beneficiary: Beneficiary) {
    setEditingBeneficiaryId(beneficiary.id);
    setPhotoUpload(null);
    setPhotoPreview(beneficiary.photoUrl || null);
    setForm({ ...beneficiary, needs: beneficiary.needs || [] });
    setSelected(null);
    setShowBeneficiary(true);
  }

  async function handleBeneficiaryPhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return; }
    if (file.size > 12 * 1024 * 1024) { setError('Choose an image smaller than 12 MB.'); return; }
    setError('');
    try {
      const source = await new Promise<HTMLImageElement>((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image.')); };
        img.src = url;
      });
      const scale = Math.min(1, 1000 / Math.max(source.width, source.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(source.width * scale);
      canvas.height = Math.round(source.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Image processing is not supported on this device.');
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      const data = dataUrl.split(',')[1];
      setPhotoUpload({ data, contentType: 'image/jpeg' });
      setPhotoPreview(dataUrl);
    } catch (err: any) { setError(err?.message || 'Unable to process this photo.'); }
  }

  async function saveDistribution(e: React.FormEvent) {
    e.preventDefault();
    if (
      !distForm.beneficiaryId ||
      !distForm.item?.trim() ||
      !distForm.quantity?.trim()
    ) {
      setError('Select a beneficiary and enter the item and quantity.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = { ...distForm, beneficiaryName: beneficiaries.find(b => b.id === distForm.beneficiaryId)?.fullName || '' };
      let submittedForApproval = false;
      if (editingDistributionId) {
        const saved = await api.put(`/api/distributions/${encodeURIComponent(editingDistributionId)}`, payload);
        submittedForApproval = Boolean(saved.data?.pendingApproval);
      } else {
        await api.post('/api/distributions', payload);
      }
      if (submittedForApproval) window.alert('Your distribution changes have been submitted. The official record will remain unchanged until an administrator or the workspace owner approves them.');
      setEditingDistributionId(null);
      setSelectedDistribution(null);
      setShowDistribution(false);
      setDistForm({
        priority: 'Medium',
        date: new Date().toISOString().slice(0, 10),
      });
      await loadData();
      setPage('Distributions');
    } catch (e: any) {
      setError(
        e?.response?.data?.error ||
          'Unable to save distribution. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  const filtered = useMemo(
    () =>
      beneficiaries.filter(b =>
        b &&
        [b.fullName, b.id, b.phone, b.address].some(v =>
          (v || '').toLowerCase().includes(search.toLowerCase())
        ) &&
        (genderFilter === 'All' || b.gender === genderFilter) &&
        (paymentStatusFilter === 'All' || (b.paymentStatus || 'Pending') === paymentStatusFilter)
      ),
    [beneficiaries, search, genderFilter, paymentStatusFilter]
  );
  const filteredDistributions = useMemo(() => distributions.filter(d => {
    const matchesSearch = [d.beneficiaryName, d.item, d.date, d.priority, d.distributedBy, d.verifiedBy].some(v => (v || '').toLowerCase().includes(distributionSearch.toLowerCase()));
    return matchesSearch && (distributionPriorityFilter === 'All' || d.priority === distributionPriorityFilter) && (distributionItemFilter === 'All' || d.item === distributionItemFilter) && (!distributionFromDate || (d.date || '') >= distributionFromDate) && (!distributionToDate || (d.date || '') <= distributionToDate);
  }), [distributions, distributionSearch, distributionPriorityFilter, distributionItemFilter, distributionFromDate, distributionToDate]);

  const matchingNeedBeneficiaries = selectedNeedCategory ? beneficiaries.filter(b => b?.needs?.includes(selectedNeedCategory)) : [];
  function beginDistributionEdit(distribution: Distribution) {
    setEditingDistributionId(distribution.id);
    setDistForm({ ...distribution });
    setSelectedDistribution(null);
    setShowDistribution(true);
  }
  function startNewDistribution() {
    setEditingDistributionId(null);
    setDistForm({ priority: 'Medium', date: new Date().toISOString().slice(0, 10) });
    setShowDistribution(true);
  }
  async function deleteDistribution() {
    if (!selectedDistribution) return;
    if (!window.confirm(`Delete the ${selectedDistribution.item} distribution record for ${selectedDistribution.beneficiaryName}? This cannot be undone.`)) return;
    setSaving(true); setError('');
    try {
      const result = await api.delete(`/api/distributions/${encodeURIComponent(selectedDistribution.id)}`);
      setSelectedDistribution(null);
      if (result.data?.pendingApproval) {
        window.alert('Your deletion request has been submitted. The distribution record remains unchanged until an administrator or the workspace owner approves it.');
        return;
      }
      await loadData();
    }
    catch (e: any) { setError(e?.response?.data?.error || 'Unable to delete distribution. Please try again.'); }
    finally { setSaving(false); }
  }
  const thisMonth = new Date().getMonth();
  const monthly = monthNames.map((m, i) => ({
    month: m,
    count: distributions.filter(d => {
      const dt = new Date(d.date);
      return (
        !Number.isNaN(dt.getTime()) &&
        dt.getMonth() === i &&
        dt.getFullYear() === new Date().getFullYear()
      );
    }).length,
  }));
  const maxMonthly = Math.max(1, ...monthly.map(x => x.count));
  const needsCounts = needOptions
    .map(n => ({
      name: n,
      count: beneficiaries.filter(b => b?.needs?.includes(n)).length,
    }))
    .sort((a, b) => b.count - a.count);
  const recent = [...distributions]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 6);

  const nav = [
    { name: 'Overview', icon: LayoutDashboard, group: 'WORKSPACE' },
    { name: 'Beneficiaries', icon: Users, group: 'WORKSPACE' },
    { name: 'Distributions', icon: Package, group: 'WORKSPACE' },
    { name: 'Needs assessment', icon: HeartHandshake, group: 'WORKSPACE' },
    { name: 'Reports', icon: ChartNoAxesCombined, group: 'INSIGHTS' },
    { name: 'Team access', icon: UserRoundPlus, group: 'TEAM' },
    { name: 'Approvals', icon: ClipboardList, group: 'TEAM' },
  ];

  function field(label: string, key: string, type = 'text', placeholder = '') {
    return (
      <label className="field">
        <span>{label}</span>
        <input
          type={type}
          placeholder={placeholder}
          value={form[key] || ''}
          onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
        />
      </label>
    );
  }
  function selectField(label: string, key: string, options: string[]) {
    return (
      <label className="field">
        <span>{label}</span>
        <select
          value={form[key] || ''}
          onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
        >
          <option value="">Select…</option>
          {options.map(o => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
    );
  }
  function section(title: string, subtitle: string, children: React.ReactNode) {
    return (
      <div className="form-section">
        <div className="form-section-title">
          <div>
            <h3>{title}</h3>
            <p>{subtitle}</p>
          </div>
        </div>
        <div className="form-grid">{children}</div>
      </div>
    );
  }

  if (!adminMode) return (
    <div className="public-dashboard">
      <style>{`
        .public-dashboard{min-height:100vh;background:linear-gradient(135deg,#f2f4eb 0%,#e8eee3 100%);padding:48px 22px;color:#26382f;font-family:inherit}
        .public-wrap{max-width:1080px;margin:0 auto}
        .public-brand{display:flex;align-items:center;gap:14px;margin-bottom:42px}
        .public-mark{width:54px;height:54px;border-radius:18px;background:linear-gradient(145deg,#79a77c,#345b43);color:white;display:grid;place-items:center;box-shadow:0 8px 22px #345b4328}
        .public-brand strong{display:block;letter-spacing:.12em;font-size:13px}
        .public-brand small{display:block;color:#718074;letter-spacing:.14em;font-size:10px;margin-top:4px}
        .public-hero{background:#fffef9;border:1px solid #e1e4d8;border-radius:28px;padding:38px;box-shadow:0 18px 50px #2b3c2910}
        .public-kicker{font-size:11px;letter-spacing:.18em;font-weight:800;color:#6c896d}
        .public-hero h1{font-size:clamp(30px,5vw,48px);line-height:1.08;margin:12px 0;color:#24372e}
        .public-hero p{color:#68766b;max-width:650px;line-height:1.7;margin:0}
        .public-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:24px}
        .public-stat{background:#fffef9;border:1px solid #e1e4d8;border-radius:20px;padding:22px}
        .public-stat span{font-size:12px;color:#718074;display:block}
        .public-stat strong{font-size:32px;display:block;margin-top:12px;color:#294333}
        .public-lower{display:grid;grid-template-columns:1.3fr 1fr;gap:16px;margin-top:16px}
        .public-panel{background:#fffef9;border:1px solid #e1e4d8;border-radius:20px;padding:24px}
        .public-panel h2{font-size:17px;margin:0 0 16px}
        .public-need{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #edf0e8;color:#5c6d60;font-size:13px}
        .public-note{background:#f1f5ed;border-radius:14px;padding:16px;color:#5d705f;font-size:13px;line-height:1.65}
        .public-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:24px 4px;color:#778478;font-size:12px}
        .public-admin{border:0;background:transparent;color:#58765c;text-decoration:underline;cursor:pointer;font:inherit}
        @media(max-width:760px){.public-dashboard{padding:24px 14px}.public-hero{padding:26px 22px}.public-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.public-lower{grid-template-columns:1fr}.public-stat strong{font-size:28px}}
      `}</style>
      <div className="public-wrap">
        <div className="public-brand">
          <div className="public-mark"><HeartHandshake size={28}/></div>
          <div><strong>TIMI PRECIOUS FOUNDATION</strong><small>FOUNDATION HUB · ADO EKITI, NIGERIA</small></div>
        </div>
        <section className="public-hero">
          <div className="public-kicker">FOUNDATION AT A GLANCE</div>
          <h1>Care, dignity and support for our community.</h1>
          <p>Welcome to the Timi Precious Foundation public dashboard. This page shares high-level programme impact while keeping beneficiary identities and private records protected.</p>
        </section>
        {publicLoading ? <div className="public-panel" style={{marginTop:18}}>Loading foundation impact summary…</div> : publicSummary ? <>
          <div className="public-stats">
            <div className="public-stat"><span>Registered beneficiaries</span><strong>{Number(publicSummary.totalBeneficiaries||0).toLocaleString()}</strong></div>
            <div className="public-stat"><span>Total distributions</span><strong>{Number(publicSummary.totalDistributions||0).toLocaleString()}</strong></div>
            <div className="public-stat"><span>Distributions this month</span><strong>{Number(publicSummary.distributionsThisMonth||0).toLocaleString()}</strong></div>
            <div className="public-stat"><span>Support needs identified</span><strong>{Number(publicSummary.totalNeedsIdentified||0).toLocaleString()}</strong></div>
          </div>
          <div className="public-lower">
            <section className="public-panel">
              <h2>Areas of support</h2>
              {(Array.isArray(publicSummary.needs)?publicSummary.needs:[]).length ? publicSummary.needs.map((item:any)=><div className="public-need" key={item.name}><span>{item.name}</span><strong>{Number(item.count||0).toLocaleString()}</strong></div>) : <div className="public-note">Support category summaries will appear here as programme records are added.</div>}
            </section>
            <section className="public-panel">
              <h2>Privacy and protection</h2>
              <div className="public-note"><ShieldCheck size={18} style={{verticalAlign:'middle',marginRight:7}}/> This public view contains summary figures only. It does not display names, contact details, bank information, health information, beneficiary profiles or internal approval records. Editing and management tools remain restricted.</div>
            </section>
          </div>
        </> : <div className="public-panel" style={{marginTop:18}}>The public impact summary is temporarily unavailable. Please refresh this page later.</div>}
        <footer className="public-footer"><span>© {new Date().getFullYear()} Timi Precious Foundation</span><span>Public impact dashboard</span></footer>
      </div>
    </div>
  );

  if (authLoading || (authUser && currentRole && loading)) return (
    <div className="loading-screen"><div className="brand-mark"><HeartHandshake size={27} /></div><span>Preparing your secure foundation workspace…</span></div>
  );
  if (!authUser) return (
    <div className="auth-screen"><div className="auth-card">
      <div className="brand-mark large"><HeartHandshake size={34} /></div>
      <span className="eyebrow">TIMI PRECIOUS FOUNDATION HUB</span>
      <h1>{authView === 'register' ? 'Create your team account' : 'Welcome back'}</h1>
      <p>{authView === 'register' ? 'Register with your invited email address to join the foundation workspace.' : 'Sign in securely to access beneficiary records, distributions and reports.'}</p>
      <div className="auth-assurance"><ShieldCheck size={18}/><span>Protected workspace · Access by invitation only</span></div>
      {pendingInviteEmail && <div className="auth-assurance invite-recipient-callout"><Mail size={18}/><span>This invitation was sent to <strong>{pendingInviteEmail}</strong>. Sign in with this exact email address to activate access.</span></div>}
      {authError && <div className="error-banner">{authError}</div>}
      <form onSubmit={beginSignIn} className="auth-form">
        {authView === 'register' && <label className="field"><span>Full name</span><input required autoComplete="name" value={authFullName} onChange={e=>setAuthFullName(e.target.value)} placeholder="Your full name"/></label>}
        <label className="field"><span>Email address</span><input type="email" required autoComplete="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="name@example.com"/></label>
        <label className="field"><span>Password</span><input type="password" required minLength={8} autoComplete={authView==='register'?'new-password':'current-password'} value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="At least 8 characters"/></label>
        <button className="primary-btn auth-submit" type="submit">{authView === 'register' ? 'Create account' : 'Sign in securely'} <ArrowUpRight size={17}/></button>
      </form>
      <p className="auth-switch">{authView === 'register' ? 'Already registered?' : 'New team member?'} <button onClick={() => { const next = authView === 'register' ? 'login' : 'register'; setAuthView(next); window.location.hash = '#' + next; setAuthError(''); }}>{authView === 'register' ? 'Sign in' : 'Register'}</button></p>
      <small className="auth-footnote">Use the same email address that received your team invitation. Your access level is assigned by a foundation administrator.</small>
    </div></div>
  );
  if (authUser && pendingInviteCode) return (
    <div className="auth-screen"><div className="auth-card">
      <div className="brand-mark large"><UserRoundPlus size={32}/></div><span className="eyebrow">TEAM INVITATION</span>
      <h1>Join the foundation team</h1>
      <p>This invitation was sent to <strong>{pendingInviteEmail || authUser.email}</strong>.</p>
      <div className="auth-assurance invite-recipient-callout"><Mail size={18}/><span>Signed in as <strong>{authUser.email}</strong>. Access will be assigned to this account only after the email matches the invitation.</span></div>
      {authError && <div className="error-banner">{authError}</div>}
      <button className="primary-btn auth-submit" disabled={teamBusy} onClick={acceptTeamInvite}>{teamBusy ? 'Activating access…' : 'Accept invitation and continue'}</button>
      <button className="text-action auth-signout" onClick={signOut}>Sign out and use another email</button>
    </div></div>
  );
  if (authUser && currentRole && showAccountProfile) return (
    <div className="account-profile-screen">
      <section className="account-profile-card">
        <div className="account-profile-brand">
          <div className="brand-mark"><HeartHandshake size={25} /></div>
          <div><strong>TIMI PRECIOUS FOUNDATION HUB</strong><small>ADO EKITI · NIGERIA</small></div>
        </div>
        <div className="account-profile-heading">
          <span className="eyebrow">YOUR ACCOUNT</span>
          <h1>Welcome, {authUser.name || 'Foundation team member'}.</h1>
          <p>Review your account details before entering the foundation workspace.</p>
        </div>
        <div className="account-profile-avatar">{(authUser.name || authUser.email || 'U').slice(0,1).toUpperCase()}</div>
        <div className="account-profile-details">
          <div className="account-profile-detail"><span>Full name</span><strong>{authUser.name || 'Not provided by sign-in provider'}</strong></div>
          <div className="account-profile-detail"><span>Email address</span><strong>{authUser.email || 'Not available'}</strong></div>
          <div className="account-profile-detail"><span>Workspace role</span><strong>{currentRole === 'owner' ? 'Workspace owner' : currentRole === 'admin' ? 'Administrator' : 'Team staff'}</strong></div>
          <div className="account-profile-detail"><span>Access status</span><strong className="account-status"><ShieldCheck size={15}/> Active account</strong></div>
        </div>
        <div className="account-profile-note"><ShieldCheck size={18}/><span>Your access is managed by the foundation. Only your assigned role determines which records and administration tools you can use.</span></div>
        <button className="primary-btn account-continue" onClick={() => { sessionStorage.setItem('foundation-profile-seen','1'); setShowAccountProfile(false); setPage('Overview'); window.location.hash = '#overview'; }}>Continue to workspace <ArrowUpRight size={17}/></button>
        <button className="text-action account-signout" onClick={signOut}><LogOut size={15}/> Log out</button>
      </section>
    </div>
  );
  if (authUser && !currentRole) return (
    <div className="auth-screen"><div className="auth-card">
      <div className="brand-mark large"><ShieldCheck size={32}/></div><span className="eyebrow">ACCESS PENDING</span>
      <h1>Your account is not yet on the team</h1><p>You are signed in as <strong>{authUser.email}</strong>, but this email does not have an active foundation role.</p>
      <div className="auth-assurance"><Mail size={18}/><span>Ask an administrator to invite this exact email address. If this is the first account for a new workspace, claim the owner role using the one-time setup code supplied with the deployment.</span></div>
      <label className="field"><span>One-time owner setup code</span><input value={setupCode} onChange={e=>setSetupCode(e.target.value)} placeholder="Enter setup code"/></label>
      <button className="primary-btn auth-submit" disabled={!setupCode.trim()} onClick={claimWorkspaceOwner}>Claim workspace owner access</button>
      {authError && <div className="error-banner">{authError}</div>}
      <button className="outline-btn auth-submit" onClick={signOut}>Sign out</button>
    </div></div>
  );
  return (
    <div className="app-shell">
      <aside className={'sidebar ' + (mobileNav ? 'mobile-open' : '')}>
        <div className="side-brand">
          <div className="brand-mark">
            <HeartHandshake size={25} />
          </div>
          <div>
            <strong>TIMI PRECIOUS</strong>
            <small>FOUNDATION HUB</small>
          </div>
          <button className="mobile-close" onClick={() => setMobileNav(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="side-org">
          ADO EKITI <span>·</span> NIGERIA
        </div>
        {['WORKSPACE', 'INSIGHTS', 'TEAM'].map(group => (
          <div className="nav-group" key={group}>
            <div className="nav-label">{group}</div>
            {nav
              .filter(n => n.group === group && (n.name !== 'Approvals' || ['owner','admin'].includes(currentRole || '')))
              .map(n => (
                <button
                  key={n.name}
                  className={'nav-link ' + (page === n.name ? 'active' : '')}
                  onClick={() => {
                    setPage(n.name);
                    setMobileNav(false);
                  }}
                >
                  <n.icon size={18} />
                  <span>{n.name}</span>
                  {n.name === 'Beneficiaries' && (
                    <small>{beneficiaries.length}</small>
                  )}
                  {n.name === 'Approvals' && approvalRequests.filter(item => item.status === 'pending').length > 0 && (
                    <small>{approvalRequests.filter(item => item.status === 'pending').length}</small>
                  )}
                </button>
              ))}
          </div>
        ))}
        <div className="sidebar-bottom">
          <div className="impact-note">
            <div className="impact-icon">
              <Sparkles size={17} />
            </div>
            <strong>Small acts. Lasting impact.</strong>
            <p>Every record helps us deliver care with dignity.</p>
          </div>
          <div className="profile-row">
            <div className="avatar">{(authUser.name || authUser.email || "F").slice(0,1).toUpperCase()}</div>
            <div className="profile-text"><strong>{authUser.name || authUser.email}</strong><small>{currentRole === "owner" ? "Workspace owner" : currentRole === "admin" ? "Administrator" : "Team staff"}</small></div>
            <button className="logout-btn" type="button" onClick={signOut}><LogOut size={16}/><span>Log out</span></button>
          </div>
        </div>
      </aside>
      {mobileNav && (
        <div className="mobile-scrim" onClick={() => setMobileNav(false)} />
      )}
      <main className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button
              className="mobile-menu icon-btn"
              onClick={() => setMobileNav(true)}
            >
              <Menu size={20} />
            </button>
            <div className="crumb">
              Foundation / <strong>{page}</strong>
            </div>
          </div>
          <div className="top-actions">
            <div className="today">
              <CalendarDays size={15} />
              {new Date().toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </div>
            <button className="icon-btn notification" title="Notifications">
              <Bell size={18} />
              <i />
            </button>
            <button
              className="top-avatar account-profile-trigger"
              type="button"
              title="Open account profile"
              aria-label="Open account profile and account actions"
              onClick={() => { setMobileNav(false); setShowAccountProfile(true); }}
            >
              {(authUser.name || authUser.email || 'F').slice(0, 1).toUpperCase()}
            </button>
          </div>
        </header>
        <div className="page-content">
          {error && (
            <div className="error-banner global-error">
              <span>{error}</span>
              <button onClick={() => setError('')}>
                <X size={15} />
              </button>
            </div>
          )}
          {page === 'Overview' && (
            <>
              <div className="page-heading">
                <div><span className="eyebrow">FOUNDATION AT A GLANCE</span><h1>{timeGreeting}<span className="heading-dot">.</span></h1><p>Here’s what’s happening across your beneficiary programmes.</p></div>
                <div className="heading-actions">{beneficiaries.length===0 && distributions.length===0 && <button className="outline-btn" disabled={seedingDemo} onClick={loadDemoData}><Sparkles size={16}/>{seedingDemo?'Loading demo…':'Load demo data'}</button>}<button className="primary-btn" onClick={()=>{setEditingBeneficiaryId(null);setForm({});setShowBeneficiary(true);}}><Plus size={17}/> Add beneficiary</button></div>
              </div>
              {(beneficiaries.length>0 && beneficiaries.every(b=>(b as any).isDemo) && distributions.every(d=>(d as any).isDemo)) && <div className="demo-banner"><Sparkles size={17}/><span><strong>DEMO WORKSPACE</strong> — Fictional sample records for testing. Do not use as real beneficiary information.</span></div>}
              <div className="stat-grid">
                <div className="stat-card featured dashboard-clickable" role="button" tabIndex={0} onClick={() => setPage('Beneficiaries')} onKeyDown={e => { if (e.key === 'Enter') setPage('Beneficiaries'); }}>
                  <div className="stat-top">
                    <span>Registered beneficiaries</span>
                    <span className="stat-icon">
                      <Users size={18} />
                    </span>
                  </div>
                  <div className="stat-number">
                    {beneficiaries.length.toLocaleString()}
                  </div>
                  <div className="stat-foot">
                    <span className="stat-caption">People in your care</span>
                    <span className="stat-trend">
                      <ArrowUpRight size={14} /> Active records
                    </span>
                  </div>
                </div>
                <div className="stat-card dashboard-clickable" role="button" tabIndex={0} onClick={() => setPage('Distributions')} onKeyDown={e => { if (e.key === 'Enter') setPage('Distributions'); }}>
                  <div className="stat-top">
                    <span>Distributions this month</span>
                    <span className="stat-icon peach">
                      <Package size={18} />
                    </span>
                  </div>
                  <div className="stat-number">
                    {
                      distributions.filter(d => {
                        const dt = new Date(d.date);
                        return (
                          dt.getMonth() === thisMonth &&
                          dt.getFullYear() === new Date().getFullYear()
                        );
                      }).length
                    }
                  </div>
                  <div className="stat-foot">
                    <span className="stat-caption">Support recorded</span>
                    <span className="stat-trend neutral">Current month</span>
                  </div>
                </div>
                <div className="stat-card dashboard-clickable" role="button" tabIndex={0} onClick={() => setPage('Needs assessment')} onKeyDown={e => { if (e.key === 'Enter') setPage('Needs assessment'); }}>
                  <div className="stat-top">
                    <span>Support needs identified</span>
                    <span className="stat-icon gold">
                      <HandHeart size={18} />
                    </span>
                  </div>
                  <div className="stat-number">
                    {beneficiaries.reduce(
                      (n, b) => n + (b?.needs?.length || 0),
                      0
                    )}
                  </div>
                  <div className="stat-foot">
                    <span className="stat-caption">Across all profiles</span>
                    <span className="stat-trend neutral">
                      Needs assessments
                    </span>
                  </div>
                </div>
                <div className="stat-card dashboard-clickable" role="button" tabIndex={0} onClick={() => { setSearch(''); setGenderFilter('All'); setPage('Beneficiaries'); }} onKeyDown={e => { if (e.key === 'Enter') { setSearch(''); setGenderFilter('All'); setPage('Beneficiaries'); } }}>
                  <div className="stat-top">
                    <span>People living alone</span>
                    <span className="stat-icon sage">
                      <Home size={18} />
                    </span>
                  </div>
                  <div className="stat-number">
                    {beneficiaries.filter(b => b.livingAlone === 'Yes').length}
                  </div>
                  <div className="stat-foot">
                    <span className="stat-caption">
                      May need extra check-ins
                    </span>
                    <span className="stat-trend neutral">
                      Welfare indicator
                    </span>
                  </div>
                </div>
              </div>
              <div className="dashboard-grid">
                <section className="panel distribution-chart">
                  <div className="panel-heading">
                    <div>
                      <h2>Distribution activity</h2>
                      <p>
                        Monthly support records · {new Date().getFullYear()}
                      </p>
                    </div>
                    <span className="panel-chip">YEAR TO DATE</span>
                  </div>
                  <div className="chart-total">
                    <strong>{distributions.length}</strong>
                    <span>total distributions recorded</span>
                  </div>
                  <div className="bar-chart">
                    {monthly.map((m, i) => (
                      <div className="bar-column" key={m.month}>
                        <div className="bar-value">{m.count || ''}</div>
                        <div className="bar-track">
                          <div
                            className={
                              'bar-fill ' + (i === thisMonth ? 'current' : '')
                            }
                            style={{
                              height: (m.count / maxMonthly) * 100 + '%',
                            }}
                          />
                        </div>
                        <span>{m.month}</span>
                      </div>
                    ))}
                  </div>
                  <div className="chart-legend">
                    <span />
                    <small>Number of distributions recorded per month</small>
                  </div>
                </section>
                <section className="panel needs-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Most identified needs</h2>
                      <p>Across registered beneficiaries</p>
                    </div>
                    <span className="soft-icon">
                      <HeartHandshake size={18} />
                    </span>
                  </div>
                  {needsCounts.slice(0, 5).map((n, i) => (
                    <div className="need-row" key={n.name}>
                      <div className="need-label">
                        <span>{n.name}</span>
                        <strong>{n.count}</strong>
                      </div>
                      <button className="need-view-btn" onClick={() => setSelectedNeedCategory(n.name)}>View</button>
                      <div className="need-track">
                        <div
                          style={{
                            width:
                              (n.count / Math.max(1, needsCounts[0]?.count)) *
                                100 +
                              '%',
                          }}
                          className={'need-fill fill-' + i}
                        />
                      </div>
                    </div>
                  ))}
                  {beneficiaries.length === 0 && (
                    <div className="empty-mini">
                      Needs insights will appear as you register beneficiaries.
                    </div>
                  )}
                </section>
              </div>
              <section className="panel recent-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Recent distributions</h2>
                    <p>A quick view of the latest support delivered</p>
                  </div>
                  <button
                    className="text-action"
                    onClick={() => setPage('Distributions')}
                  >
                    View all <ArrowUpRight size={15} />
                  </button>
                </div>
                {recent.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>BENEFICIARY</th>
                          <th>ITEM DISTRIBUTED</th>
                          <th>QUANTITY</th>
                          <th>DATE</th>
                          <th>PRIORITY</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recent.map(d => (
                          <tr key={d.id}>
                            <td>
                              <div className="person-cell">
                                <span className="mini-avatar">
                                  {(d.beneficiaryName || '?').slice(0, 1)}
                                </span>
                                <strong>
                                  {d.beneficiaryName || 'Beneficiary'}
                                </strong>
                              </div>
                            </td>
                            <td>{d.item}</td>
                            <td>{d.quantity}</td>
                            <td>{d.date}</td>
                            <td>
                              <span
                                className={
                                  'priority ' +
                                  (d.priority || 'Medium').toLowerCase()
                                }
                              >
                                {d.priority || 'Medium'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <Package size={23} />
                    </div>
                    <strong>No distributions recorded yet</strong>
                    <p>
                      Once support is delivered, your activity will appear here.
                    </p>
                    <button
                      className="outline-btn"
                      onClick={startNewDistribution}
                    >
                      <Plus size={15} /> Record distribution
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
          {page === 'Beneficiaries' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">PEOPLE FIRST</span>
                  <h1>
                    Beneficiaries<span className="heading-dot">.</span>
                  </h1>
                  <p>
                    Manage beneficiary profiles and their individual support
                    history.
                  </p>
                </div>
                <button
                  className="primary-btn"
                  onClick={() => {
                    setEditingBeneficiaryId(null);
                    setForm({});
                    setShowBeneficiary(true);
                  }}
                >
                  <Plus size={17} /> Add beneficiary
                </button>
              </div>
              <div className="stat-grid compact-stats beneficiary-status-summary">
                <div className="stat-card"><div className="stat-top"><span>Profiles loaded</span><Users size={18} /></div><div className="stat-number">{beneficiaries.length}</div><div className="stat-caption">Beneficiary records currently loaded</div></div>
                <div className="stat-card"><div className="stat-top"><span>Settled</span><ShieldCheck size={18} /></div><div className="stat-number">{beneficiaries.filter(b => b.paymentStatus === 'Settled').length}</div><div className="stat-caption">Marked as settled</div></div>
                <div className="stat-card"><div className="stat-top"><span>Pending</span><Activity size={18} /></div><div className="stat-number">{beneficiaries.filter(b => (b.paymentStatus || 'Pending') === 'Pending').length}</div><div className="stat-caption">Awaiting settlement</div></div>
              </div>
              <div className="toolbar">
                <div className="search-box">
                  <Search size={17} />
                  <input
                    placeholder="Search by name, ID, phone or address…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="filter-select"
                  value={genderFilter}
                  onChange={e => setGenderFilter(e.target.value)}
                  aria-label="Filter beneficiaries by gender"
                >
                  <option value="All">All genders</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
                <select className="filter-select" value={paymentStatusFilter} onChange={e => setPaymentStatusFilter(e.target.value)} aria-label="Filter by payment status">
                  <option value="All">All payment statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Settled">Settled</option>
                </select>
                <button
                  className="outline-btn export-btn"
                  onClick={() => exportRowsToCsv('foundation-beneficiaries.csv', filtered.map(b => ({
                    beneficiaryId: b.id,
                    fullName: b.fullName,
                    gender: b.gender,
                    age: b.age,
                    phone: b.phone,
                    address: b.address || b.residence,
                    bankAccountName: b.bankAccountName,
                    bankName: b.bankName,
                    bankAccountNumber: b.bankAccountNumber,
                    paymentStatus: b.paymentStatus || 'Pending',
                    action: b.action,
                    comment: b.comment,
                    needs: b.needs || [],
                    healthConditions: b.healthConditions,
                    medications: b.medications,
                    nextOfKin: b.nextOfKin,
                    nextOfKinPhone: b.nextOfKinPhone,
                  })))}
                >
                  <Download size={15} /> Export CSV
                </button>
                <button className="outline-btn export-btn" onClick={() => exportRowsToPdf('Beneficiary Register', filtered.map(b => ({
                  beneficiaryId: b.id, fullName: b.fullName, gender: b.gender, age: b.age, phone: b.phone,
                  address: b.address || b.residence, bankAccountName: b.bankAccountName, bankName: b.bankName,
                  bankAccountNumber: b.bankAccountNumber, paymentStatus: b.paymentStatus || 'Pending', action: b.action, comment: b.comment, needs: b.needs || [],
                  nextOfKin: b.nextOfKin, nextOfKinPhone: b.nextOfKinPhone,
                })))}><FileText size={15} /> Export PDF</button>
                <span className="result-count">{filtered.length} matching · {beneficiaries.length} loaded</span>
              </div>
              <section className="panel table-panel">
                {filtered.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>BENEFICIARY</th>
                          <th>BENEFICIARY ID</th>
                          <th>AGE</th>
                          <th>PHONE</th>
                          <th>LOCATION</th>
                          <th>NEEDS</th>
                          <th>OFFICE COMMENT</th>
                          <th>ACTION</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(b => (
                          <tr
                            key={b.id}
                            onClick={() => setSelected(b)}
                            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(b); } }}
                            tabIndex={0}
                            role="button"
                            aria-label={`View ${b.fullName} beneficiary details`}
                            className="click-row"
                          >
                            <td>
                              <div className="person-cell">
                                <span className="mini-avatar">
                                  {b.fullName.slice(0, 1).toUpperCase()}
                                </span>
                                <strong>{b.fullName}</strong>
                              </div>
                            </td>
                            <td>
                              <span className="id-text">
                                {b.id.slice(0, 8).toUpperCase()}
                              </span>
                            </td>
                            <td>{b.age || '—'}</td>
                            <td>{b.phone || '—'}</td>
                            <td>{b.address || b.residence || '—'}</td>
                            <td>
                              <span className="need-count">
                                {b.needs?.length || 0} identified
                              </span>
                            </td>
                            <td><span className="beneficiary-comment-preview">{b.comment || 'No comment'}</span></td>
                            <td>
                              <select
                                className={`beneficiary-status-select ${(b.paymentStatus || 'Pending').toLowerCase()}`}
                                aria-label={`Payment status for ${b.fullName}`}
                                value={b.paymentStatus || 'Pending'}
                                onClick={e => e.stopPropagation()}
                                onChange={e => {
                                  e.stopPropagation();
                                  updateBeneficiaryStatus(b, e.target.value as 'Settled' | 'Pending');
                                }}
                              >
                                <option value="Pending">Pending</option>
                                <option value="Settled">Settled</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <Users size={23} />
                    </div>
                    <strong>
                      {search
                        ? 'No matching beneficiaries'
                        : 'Your beneficiary register is ready'}
                    </strong>
                    <p>
                      {search
                        ? 'Try a different search term.'
                        : 'Add your first beneficiary to begin building the foundation register.'}
                    </p>
                    {!search && (
                      <button
                        className="primary-btn"
                        onClick={() => setShowBeneficiary(true)}
                      >
                        <Plus size={16} /> Add beneficiary
                      </button>
                    )}
                  </div>
                )}
              </section>
              {beneficiaryCursor && <div className="load-more-wrap"><span>More beneficiary records are available.</span><button className="outline-btn" disabled={loadingMore} onClick={() => loadMoreRecords('beneficiaries')}>{loadingMore ? 'Loading…' : 'Load more beneficiaries'}</button></div>}
            </>
          )}
          {page === 'Distributions' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">DELIVERING SUPPORT</span>
                  <h1>
                    Distributions<span className="heading-dot">.</span>
                  </h1>
                  <p>
                    Keep an accurate record of every item and support delivered.
                  </p>
                </div>
                <button
                  className="primary-btn"
                  onClick={startNewDistribution}
                >
                  <Plus size={17} /> Record distribution
                </button>
              </div>
              <div className="stat-grid compact-stats">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total distributions</span>
                    <Package size={18} />
                  </div>
                  <div className="stat-number">{distributions.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-top">
                    <span>High priority records</span>
                    <Activity size={18} />
                  </div>
                  <div className="stat-number">
                    {distributions.filter(d => d.priority === 'High').length}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Unique recipients</span>
                    <Users size={18} />
                  </div>
                  <div className="stat-number">
                    {new Set(distributions.map(d => d.beneficiaryId)).size}
                  </div>
                </div>
              </div>
              <div className="toolbar distribution-toolbar">
                <div className="search-box">
                  <Search size={17} />
                  <input
                    placeholder="Search beneficiary, item, date or priority…"
                    value={distributionSearch}
                    onChange={e => setDistributionSearch(e.target.value)}
                  />
                </div>
                <select className="filter-select" value={distributionPriorityFilter} onChange={e => setDistributionPriorityFilter(e.target.value)} aria-label="Filter by priority"><option value="All">All priorities</option><option>High</option><option>Medium</option><option>Low</option></select>
                <select className="filter-select" value={distributionItemFilter} onChange={e => setDistributionItemFilter(e.target.value)} aria-label="Filter by support item"><option value="All">All items</option>{Array.from(new Set(distributions.map(d => d.item).filter(Boolean))).sort().map(item => <option key={item}>{item}</option>)}</select>
                <label className="date-filter"><span>From</span><input type="date" value={distributionFromDate} onChange={e => setDistributionFromDate(e.target.value)} /></label>
                <label className="date-filter"><span>To</span><input type="date" value={distributionToDate} onChange={e => setDistributionToDate(e.target.value)} /></label>
                <button className="outline-btn" onClick={() => { setDistributionSearch(''); setDistributionPriorityFilter('All'); setDistributionItemFilter('All'); setDistributionFromDate(''); setDistributionToDate(''); }}>Reset filters</button>
                <button
                  className="outline-btn export-btn"
                  onClick={() => exportRowsToCsv('foundation-distributions.csv', filteredDistributions.map(d => ({
                    beneficiaryId: d.beneficiaryId,
                    beneficiaryName: d.beneficiaryName,
                    item: d.item,
                    quantity: d.quantity,
                    dateReceived: d.date,
                    priority: d.priority,
                    distributedBy: d.distributedBy,
                    verifiedBy: d.verifiedBy,
                    remarks: d.remarks,
                  })))}
                >
                  <Download size={15} /> Export CSV
                </button>
                <button className="outline-btn export-btn" onClick={() => exportRowsToPdf('Distribution Register', filteredDistributions.map(d => ({
                  beneficiaryId: d.beneficiaryId, beneficiaryName: d.beneficiaryName, item: d.item, quantity: d.quantity,
                  dateReceived: d.date, priority: d.priority, distributedBy: d.distributedBy, verifiedBy: d.verifiedBy, remarks: d.remarks,
                })))}><FileText size={15} /> Export PDF</button>
                <span className="result-count">{filteredDistributions.length} records</span>
              </div>
              <section className="panel table-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Distribution register</h2>
                    <p>All recorded support transactions</p>
                  </div>
                </div>
                {filteredDistributions.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>BENEFICIARY</th>
                          <th>ITEM(S) DISTRIBUTED</th>
                          <th>QUANTITY</th>
                          <th>DATE RECEIVED</th>
                          <th>PRIORITY</th>
                          <th>DISTRIBUTED BY</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...filteredDistributions]
                          .sort((a, b) =>
                            (b.date || '').localeCompare(a.date || '')
                          )
                          .map(d => (
                            <tr key={d.id} className="click-row" role="button" tabIndex={0} onClick={() => setSelectedDistribution(d)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedDistribution(d); } }}>
                              <td>
                                <strong>{d.beneficiaryName || '—'}</strong>
                              </td>
                              <td>{d.item}</td>
                              <td>{d.quantity}</td>
                              <td>{d.date}</td>
                              <td>
                                <span
                                  className={
                                    'priority ' +
                                    (d.priority || 'Medium').toLowerCase()
                                  }
                                >
                                  {d.priority || 'Medium'}
                                </span>
                              </td>
                              <td>{d.distributedBy || '—'}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <Package size={23} />
                    </div>
                    <strong>{distributionSearch ? 'No matching distributions' : 'No distribution entries yet'}</strong>
                    <p>
                      {distributionSearch
                        ? 'Try a different search term.'
                        : 'Record a completed support handover to start your distribution history.'}
                    </p>
                    <button
                      className="primary-btn"
                      onClick={startNewDistribution}
                    >
                      <Plus size={16} /> Record distribution
                    </button>
                  </div>
                )}
              </section>
              {distributionCursor && <div className="load-more-wrap"><span>More distribution records are available.</span><button className="outline-btn" disabled={loadingMore} onClick={() => loadMoreRecords('distributions')}>{loadingMore ? 'Loading…' : 'Load more distributions'}</button></div>}
            </>
          )}
          {page === 'Needs assessment' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">UNDERSTANDING NEEDS</span>
                  <h1>
                    Needs assessment<span className="heading-dot">.</span>
                  </h1>
                  <p>
                    See where support is needed most across your beneficiary
                    community.
                  </p>
                </div>
              </div>
              <div className="needs-summary">
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Support needs overview</h2>
                      <p>Number of beneficiaries identifying each area</p>
                    </div>
                  </div>
                  {needsCounts.map((n, i) => (
                    <div className="need-row large-need" key={n.name}>
                      <div className="need-label">
                        <span>{n.name}</span>
                        <strong>
                          {n.count} <small>people</small>
                        </strong>
                      </div>
                      <div className="need-track">
                        <div
                          style={{
                            width:
                              (n.count / Math.max(1, needsCounts[0]?.count)) *
                                100 +
                              '%',
                          }}
                          className={'need-fill fill-' + (i % 5)}
                        />
                      </div>
                      <button className="need-view-btn" onClick={() => setSelectedNeedCategory(n.name)}>View beneficiaries <ArrowUpRight size={13} /></button>
                    </div>
                  ))}
                </div>
                <div className="panel needs-insight">
                  <div className="soft-icon">
                    <Sparkles size={20} />
                  </div>
                  <h2>Community insight</h2>
                  <p>
                    As beneficiary assessments are completed, this view helps
                    your team understand the most common support requirements
                    and plan distribution priorities.
                  </p>
                  <div className="insight-stat">
                    <strong>{beneficiaries.length}</strong>
                    <span>profiles assessed</span>
                  </div>
                  <div className="insight-stat">
                    <strong>
                      {
                        beneficiaries.filter(
                          b => b.medicalSupervision === 'Yes'
                        ).length
                      }
                    </strong>
                    <span>requiring regular medical supervision</span>
                  </div>
                  <div className="insight-stat">
                    <strong>
                      {
                        beneficiaries.filter(b => b.livingAlone === 'Yes')
                          .length
                      }
                    </strong>
                    <span>currently living alone</span>
                  </div>
                </div>
              </div>
            </>
          )}
          {page === 'Approvals' && ['owner','admin'].includes(currentRole || '') && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">REVIEW & CONTROL</span>
                  <h1>Change approvals<span className="heading-dot">.</span></h1>
                  <p>Staff can submit changes to foundation records. Review the proposed changes before they become part of the official register.</p>
                </div>
                <div className="heading-actions"><button className="outline-btn" onClick={loadApprovals} disabled={approvalRefreshing || approvalBusy}><RefreshCw size={16} className={approvalRefreshing ? 'spin' : ''}/> {approvalRefreshing ? 'Refreshing…' : 'Refresh requests'}</button></div>
              </div>
              {approvalMessage && <div className="report-note approval-message">{approvalMessage}</div>}
              <div className="approval-summary">
                <div><strong>{approvalRequests.filter(item => item.status === 'pending').length}</strong><span>Awaiting review</span></div>
                <div><strong>{approvalRequests.filter(item => item.status === 'approved').length}</strong><span>Approved</span></div>
                <div><strong>{approvalRequests.filter(item => item.status === 'rejected').length}</strong><span>Rejected</span></div>
              </div>
              <section className="panel approval-panel">
                <div className="panel-heading"><div><h2>Requests & approval history</h2><p>Every decision records the reviewing administrator or owner.</p></div><span className="panel-chip">AUDIT TRAIL</span></div>
                <div className="approval-filters">
                  <label className="approval-search"><Search size={16}/><input value={approvalSearch} onChange={e=>setApprovalSearch(e.target.value)} placeholder="Search beneficiary, staff name or email…" aria-label="Search approval requests"/></label>
                  <label><span>Status</span><select value={approvalStatusFilter} onChange={e=>setApprovalStatusFilter(e.target.value)}><option value="All">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
                  <label><span>Record type</span><select value={approvalTypeFilter} onChange={e=>setApprovalTypeFilter(e.target.value)}><option value="All">All records</option><option value="beneficiary">Beneficiaries</option><option value="distribution">Distributions</option></select></label>
                  <label><span>Action</span><select value={approvalActionFilter} onChange={e=>setApprovalActionFilter(e.target.value)}><option value="All">All actions</option><option value="update">Edits</option><option value="delete">Deletions</option><option value="photo">Photo changes</option></select></label>
                  <button type="button" className="approval-clear-filters" onClick={()=>{setApprovalSearch('');setApprovalStatusFilter('All');setApprovalTypeFilter('All');setApprovalActionFilter('All');}}>Clear filters</button>
                </div>
                <div className="approval-results-count">Showing {approvalRequests.filter((request:any) => {
                  const before = request.before || {};
                  const after = request.after || {};
                  const recordName = request.entityType === 'beneficiary' ? (after.fullName || before.fullName || '') : (after.beneficiaryName || before.beneficiaryName || '');
                  const haystack = [recordName, request.requesterName, request.requesterEmail, request.approvedByName, request.approvedByEmail, request.rejectedByName, request.rejectedByEmail, request.entityType, request.action].join(' ').toLowerCase();
                  return (approvalStatusFilter === 'All' || request.status === approvalStatusFilter)
                    && (approvalTypeFilter === 'All' || request.entityType === approvalTypeFilter)
                    && (approvalActionFilter === 'All' || request.action === approvalActionFilter)
                    && (!approvalSearch.trim() || haystack.includes(approvalSearch.trim().toLowerCase()));
                }).length} of {approvalRequests.length} requests</div>
                <div className="approval-list">
                  {approvalRequests.filter((request:any) => {
                    const before = request.before || {};
                    const after = request.after || {};
                    const recordName = request.entityType === 'beneficiary' ? (after.fullName || before.fullName || '') : (after.beneficiaryName || before.beneficiaryName || '');
                    const haystack = [recordName, request.requesterName, request.requesterEmail, request.approvedByName, request.approvedByEmail, request.rejectedByName, request.rejectedByEmail, request.entityType, request.action].join(' ').toLowerCase();
                    return (approvalStatusFilter === 'All' || request.status === approvalStatusFilter)
                      && (approvalTypeFilter === 'All' || request.entityType === approvalTypeFilter)
                      && (approvalActionFilter === 'All' || request.action === approvalActionFilter)
                      && (!approvalSearch.trim() || haystack.includes(approvalSearch.trim().toLowerCase()));
                  }).sort((a:any, b:any) => {
                    const rank: Record<string, number> = { pending: 0, approved: 1, rejected: 2 };
                    return (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
                  }).map((request:any, index:number, ordered:any[]) => {
                    const before = request.before || {};
                    const after = request.after || {};
                    const changedKeys = Object.keys(after).filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key]) && !['photoUrl'].includes(key));
                    const title = request.entityType === 'beneficiary'
                      ? (after.fullName || before.fullName || 'Beneficiary record')
                      : (after.beneficiaryName || before.beneficiaryName || 'Distribution record');
                    const statusLabel = request.status === 'approved' ? 'Approved' : request.status === 'rejected' ? 'Rejected' : 'Pending';
                    return (
                      <React.Fragment key={request.id}>
                      {(index === 0 || ordered[index - 1].status !== request.status) && <div className="approval-section-heading"><div><h3>{request.status === 'pending' ? 'Pending requests' : request.status === 'approved' ? 'Approved requests' : 'Rejected requests'}</h3><span>{ordered.filter(item => item.status === request.status).length} {request.status} {ordered.filter(item => item.status === request.status).length === 1 ? 'request' : 'requests'}</span></div><i>{request.status === 'pending' ? 'Awaiting action' : request.status === 'approved' ? 'Completed' : 'Not approved'}</i></div>}
                      <article className="approval-card" key={request.id}>
                        <div className="approval-card-top">
                          <div><span className="approval-type">{request.entityType} · {request.action}</span><h3>{title}</h3><p>Submitted by <strong>{request.requesterName || request.requesterEmail}</strong> · {request.requesterEmail || 'Email unavailable'}</p><small>{request.createdAt ? new Date(request.createdAt).toLocaleString() : 'Submission time unavailable'}</small></div>
                          <span className={'approval-status status-' + request.status}>{statusLabel}</span>
                        </div>
                        {request.action === 'update' && changedKeys.length > 0 && (
                          <div className="approval-diff-list">
                            {changedKeys.slice(0,12).map(key => (
                              <div className="approval-diff" key={key}>
                                <strong>{key.replace(/([A-Z])/g,' $1')}</strong>
                                <span>{String(before[key] ?? '—')} <b>→</b> {Array.isArray(after[key]) ? after[key].join(', ') : String(after[key] ?? '—')}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {request.action === 'delete' && <p className="approval-delete-note">The requester proposes deleting this record. The record remains unchanged until approval.</p>}
                        {request.action === 'photo' && <p className="approval-delete-note">The requester proposes replacing the beneficiary profile photo.</p>}
                        {request.status === 'pending' ? (
                          <div className="approval-actions">
                            <button className="approval-reject-btn" disabled={approvalBusy} onClick={() => decideApproval(request,'reject')}><X size={15}/> Reject</button>
                            <button className="approval-approve-btn" disabled={approvalBusy} onClick={() => decideApproval(request,'approve')}><Check size={15}/> {approvalBusy ? 'Processing…' : 'Approve change'}</button>
                          </div>
                        ) : (
                          <div className="approval-audit">
                            <span>{request.status === 'approved' ? 'Approved by' : 'Reviewed by'} <strong>{request.approvedByName || request.rejectedByName || request.reviewedByName || 'Name unavailable'}</strong></span>
                            <span>{request.approvedByEmail || request.rejectedByEmail || request.reviewedByEmail || ''}</span>
                            <small>{request.approvedAt || request.rejectedAt || request.reviewedAt ? new Date(request.approvedAt || request.rejectedAt || request.reviewedAt).toLocaleString() : ''}</small>
                          </div>
                        )}
                      </article>
                      </React.Fragment>
                    );
                  })}
                  {approvalRequests.length === 0 && <div className="approval-empty"><ClipboardList size={26}/><strong>No change requests yet</strong><span>Staff-submitted edits will appear here for review.</span></div>}
                  {approvalRequests.length > 0 && approvalRequests.filter((request:any) => {
                    const before = request.before || {};
                    const after = request.after || {};
                    const recordName = request.entityType === 'beneficiary' ? (after.fullName || before.fullName || '') : (after.beneficiaryName || before.beneficiaryName || '');
                    const haystack = [recordName, request.requesterName, request.requesterEmail, request.approvedByName, request.approvedByEmail, request.rejectedByName, request.rejectedByEmail, request.entityType, request.action].join(' ').toLowerCase();
                    return (approvalStatusFilter === 'All' || request.status === approvalStatusFilter)
                      && (approvalTypeFilter === 'All' || request.entityType === approvalTypeFilter)
                      && (approvalActionFilter === 'All' || request.action === approvalActionFilter)
                      && (!approvalSearch.trim() || haystack.includes(approvalSearch.trim().toLowerCase()));
                  }).length === 0 && <div className="approval-empty"><Search size={26}/><strong>No matching requests</strong><span>Try changing your search or clearing one or more filters.</span></div>}
                </div>
              </section>
            </>
          )}
          {page === 'Team access' && currentRole && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">FOUNDATION PEOPLE</span>
                  <h1>Team access<span className="heading-dot">.</span></h1>
                  <p>See the people who make up your foundation team, their workspace positions and availability.</p>
                </div>
                <div className="heading-actions">
                  <button type="button" className="outline-btn" onClick={() => loadTeam(true)} disabled={teamRefreshing || teamBusy}><RefreshCw size={16} className={teamRefreshing ? 'spin' : ''}/> {teamRefreshing ? 'Refreshing…' : 'Refresh team'}</button>
                </div>
              </div>
              {teamRefreshMessage && <div className="report-note team-message" role="status">{teamRefreshMessage}</div>}
              <div className="team-summary-strip">
                <div><strong>{teamMembers.length}</strong><span>Team members</span></div>
                <div><strong>{teamMembers.filter((member:any)=>member.online).length}</strong><span>Online now</span></div>
                <div><strong>{teamMembers.filter((member:any)=>!member.online).length}</strong><span>Offline</span></div>
              </div>
              <div className="team-access-grid">
                {(['owner','admin'].includes(currentRole)) && (
                  <section className="panel team-invite-panel">
                    <div className="panel-heading"><div><h2>Invite a team member</h2><p>Send a secure invitation to a new colleague.</p></div><span className="soft-icon"><UserRoundPlus size={19}/></span></div>
                    <form onSubmit={inviteTeamMember} className="team-invite-form">
                      <label className="field"><span>Email address</span><input type="email" required value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} placeholder="name@example.com"/></label>
                      <label className="field"><span>Position / access level</span><select value={inviteRole} onChange={e=>setInviteRole(e.target.value)}><option value="staff">Staff</option>{currentRole === 'owner' && <option value="admin">Administrator</option>}</select></label>
                      <button className="primary-btn" disabled={teamBusy || !inviteEmail.trim()}>{teamBusy ? 'Sending invitation…' : 'Send invitation'} <ArrowUpRight size={16}/></button>
                    </form>
                    {inviteMessage && <div className="report-note team-message">{inviteMessage}</div>}
                    <p className="team-help">New team members must use the invited email address and accept the invitation before access is activated.</p>
                  </section>
                )}
                <section className="panel team-members-panel">
                  <div className="panel-heading"><div><h2>Foundation team directory</h2><p>{teamMembers.length} people with workspace access</p></div><span className="panel-chip">TEAM DIRECTORY</span></div>
                  <div className="team-member-list">
                    {teamMembers.map((member:any)=>(
                      <div className="team-member-row" key={member.userId}>
                        <div className="team-avatar">{(member.name || member.email || '?').slice(0,1).toUpperCase()}</div>
                        <div className="team-member-copy"><strong>{member.name || member.email || 'Team member'}</strong><small>{member.email || 'Email unavailable'}</small></div>
                        <span className={'team-role '+(member.role==='owner'?'owner':member.role==='admin'?'admin':'staff')}>{member.role==='owner'?'Owner':member.role==='admin'?'Administrator':'Staff'}</span>
                        <span className={'team-presence '+(member.online?'is-online':'is-offline')}><i/> {member.online?'Online':'Offline'}</span>
                        <small className="team-last-seen">{member.online?'Active now':member.lastSeenAt?'Last seen '+new Date(member.lastSeenAt).toLocaleString():'No recent activity'}</small>
                        {(['owner','admin'].includes(currentRole) && member.role !== 'owner' && (currentRole === 'owner' || member.role === 'staff')) && (
                          <div className="team-member-actions">
                            <button type="button" className="team-edit-btn" disabled={teamBusy} onClick={() => { setEditingTeamMember(member); setEditingTeamRole(member.role); }}><Pencil size={13}/> Edit</button>
                            <button type="button" className="team-delete-btn" disabled={teamBusy} onClick={() => removeTeamMember(member)}><Trash2 size={13}/> Delete</button>
                          </div>
                        )}
                      </div>
                    ))}
                    {teamMembers.length===0 && <div className="team-empty-state">No active team members are available yet.</div>}
                  </div>
                  {editingTeamMember && (
                    <div className="team-edit-panel">
                      <div className="team-edit-heading">
                        <div><strong>Edit team position</strong><small>{editingTeamMember.name || editingTeamMember.email}</small></div>
                        <button type="button" className="team-edit-close" aria-label="Close edit panel" onClick={() => setEditingTeamMember(null)}><X size={17}/></button>
                      </div>
                      <label className="field"><span>Workspace position</span>
                        <select value={editingTeamRole} onChange={e => setEditingTeamRole(e.target.value)}>
                          <option value="staff">Staff</option>
                          {currentRole === 'owner' && <option value="admin">Administrator</option>}
                        </select>
                      </label>
                      <div className="team-edit-actions">
                        <button type="button" className="outline-btn" onClick={() => setEditingTeamMember(null)}>Cancel</button>
                        <button type="button" className="primary-btn" disabled={teamBusy || editingTeamRole === editingTeamMember.role} onClick={saveTeamMemberRole}>{teamBusy ? 'Saving…' : 'Save changes'}</button>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
          {page === 'Reports' && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">MEASURE THE DIFFERENCE</span>
                  <h1>
                    Reports & insights<span className="heading-dot">.</span>
                  </h1>
                  <p>
                    A clear picture of the foundation’s recorded activity and
                    beneficiary needs.
                  </p>
                </div>
                <div className="heading-actions">
                  {(currentRole === 'owner' || currentRole === 'admin') && <details className="recipient-dropdown"><summary className="outline-btn"><Mail size={16}/> Email report <ChevronDown size={15}/></summary><div className="recipient-dropdown-panel"><strong>Choose recipients</strong><p>Only active foundation team accounts can receive this report.</p><div className="recipient-options">{teamMembers.map((member:any)=><label key={member.userId} className="recipient-option"><input type="checkbox" checked={selectedRecipients.includes(member.userId)} onChange={e=>setSelectedRecipients(current=>e.target.checked?[...current,member.userId]:current.filter(id=>id!==member.userId))}/><span><strong>{member.name || member.email}</strong><small>{member.email} · {member.role}</small></span></label>)}</div><button className="primary-btn recipient-send" disabled={sendingReport || selectedRecipients.length===0} onClick={()=>emailReport(selectedRecipients)}>{sendingReport ? 'Sending…' : 'Send to ' + selectedRecipients.length + ' selected'}</button></div></details>}
                  <button className="outline-btn" disabled={printBusy} onClick={printFoundationReport}><Download size={16} /> {printBusy ? 'Preparing PDF…' : 'Print / save full report'}</button>
                </div>
              </div>
              {reportEmailMessage && <div className="report-note"><Mail size={17} /> {reportEmailMessage}</div>}
              <div className="stat-grid">
                <div className="stat-card featured">
                  <div className="stat-top">
                    <span>Total beneficiaries</span>
                    <Users size={18} />
                  </div>
                  <div className="stat-number">{beneficiaries.length}</div>
                  <div className="stat-caption">Registered profiles</div>
                </div>
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total distributions</span>
                    <Package size={18} />
                  </div>
                  <div className="stat-number">{distributions.length}</div>
                  <div className="stat-caption">Recorded support handovers</div>
                </div>
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Female beneficiaries</span>
                    <HeartHandshake size={18} />
                  </div>
                  <div className="stat-number">
                    {beneficiaries.filter(b => b.gender === 'Female').length}
                  </div>
                  <div className="stat-caption">Based on recorded profiles</div>
                </div>
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Male beneficiaries</span>
                    <Users size={18} />
                  </div>
                  <div className="stat-number">
                    {beneficiaries.filter(b => b.gender === 'Male').length}
                  </div>
                  <div className="stat-caption">Based on recorded profiles</div>
                </div>
              </div>
              <div className="dashboard-grid report-grid">
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Annual distribution summary</h2>
                      <p>Records by month · {new Date().getFullYear()}</p>
                    </div>
                  </div>
                  <div className="bar-chart report-bars">
                    {monthly.map(m => (
                      <div className="bar-column" key={m.month}>
                        <div className="bar-value">{m.count || ''}</div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{
                              height: (m.count / maxMonthly) * 100 + '%',
                            }}
                          />
                        </div>
                        <span>{m.month}</span>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Distribution by priority</h2>
                      <p>Recorded priority levels</p>
                    </div>
                  </div>
                  {['High', 'Medium', 'Low'].map((p, i) => {
                    const count = distributions.filter(
                      d => d.priority === p
                    ).length;
                    return (
                      <div className="priority-report" key={p}>
                        <div>
                          <span className={'priority ' + p.toLowerCase()}>
                            {p}
                          </span>
                          <strong>{count}</strong>
                        </div>
                        <div className="need-track">
                          <div
                            className={'need-fill fill-' + i}
                            style={{
                              width:
                                (count / Math.max(1, distributions.length)) *
                                  100 +
                                '%',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </section>
              </div>
              <div className="report-note">
                <ShieldCheck size={17} /> Reports reflect records entered into
                this workspace. Confirm entries before using figures for formal
                submissions.
              </div>
            </>
          )}
        </div>
      </main>
      {showBeneficiary && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setShowBeneficiary(false);
          }}
        >
          <div className="modal wide-modal">
            <div className="modal-header">
              <div>                <span className="eyebrow">{editingBeneficiaryId ? 'UPDATE BENEFICIARY PROFILE' : 'NEW BENEFICIARY PROFILE'}</span>
                <h2>{editingBeneficiaryId ? 'Edit beneficiary details' : 'Register a beneficiary'}</h2>
                <p>{editingBeneficiaryId ? 'Update the beneficiary record and save your changes.' : 'Capture personal details and understand where support is needed.'}</p>
              </div>
              <button
                className="icon-btn"
                onClick={() => setShowBeneficiary(false)}
              >
                <X size={19} />
              </button>
            </div>
            <form onSubmit={saveBeneficiary}>
              <div className="modal-body">
                {section(
                  'Personal information',
                  'Basic identity and contact details',
                  <>
                    <div className="beneficiary-photo-field">
                      <div className="beneficiary-photo-preview">{photoPreview ? <img src={photoPreview} alt="Beneficiary preview" /> : <Users size={25} />}</div>
                      <div className="beneficiary-photo-copy"><strong>Beneficiary photograph</strong><span>Upload a clear face photo. JPG, PNG or WebP · up to 12 MB.</span><label className="outline-btn photo-upload-btn"><Plus size={15} /> {photoPreview ? 'Change photo' : 'Upload photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => handleBeneficiaryPhoto(e.target.files?.[0])} /></label></div>
                    </div>
                    {field('Full name *', 'fullName')}
                    {field('Date of birth', 'dob', 'date')}
                    {field('Age', 'age', 'number')}
                    {selectField('Gender', 'gender', [
                      'Male',
                      'Female',
                      'Other',
                    ])}
                    {selectField('Marital status', 'maritalStatus', [
                      'Single',
                      'Married',
                      'Widowed',
                      'Divorced',
                      'Separated',
                    ])}
                    {field('Nationality', 'nationality')}
                    {field('State of origin', 'stateOfOrigin')}
                    {field('Local government area', 'lga')}
                    {field('Home address', 'address')}
                    {field('Current residence', 'residence')}
                    {field('Phone number', 'phone', 'tel')}
                    {field('Next of kin / contact', 'nextOfKin')}
                    {field('Next of kin phone', 'nextOfKinPhone', 'tel')}
                  </>
                )}
                {section(
                  'Bank details',
                  'Account details for approved support payments or transfers',
                  <>
                    {field('Account name', 'bankAccountName')}
                    {field('Bank name', 'bankName')}
                    {field('Account number', 'bankAccountNumber', 'text', 'Enter the 10-digit account number')}
                  </>
                )}
                {section(
                  'Office action & comments',
                  'Record the next action and any important office notes for this beneficiary',
                  <>
                    {field('Action / follow-up', 'action', 'text', 'e.g. Schedule home visit, verify documents')}
                    <label className="field field-full"><span>Comment / office note</span><textarea rows={3} value={form.comment || ''} placeholder="Add a note about this beneficiary…" onChange={e => setForm(p => ({ ...p, comment: e.target.value }))} /></label>
                  </>
                )}
                {section(
                  'Health information',
                  'Health and ongoing care requirements',
                  <>
                    {selectField('Known health conditions?', 'hasConditions', [
                      'Yes',
                      'No',
                    ])}
                    {field('Specify health conditions', 'healthConditions')}
                    {field('Currently on medication?', 'onMedication', [
                      'Yes',
                      'No',
                    ])}
                    {field('Medication list', 'medications')}
                    {selectField('Any disability?', 'hasDisability', [
                      'Yes',
                      'No',
                    ])}
                    {field('Describe disability', 'disability')}
                    {selectField(
                      'Regular medical supervision?',
                      'medicalSupervision',
                      ['Yes', 'No']
                    )}
                  </>
                )}
                {section(
                  'Socio-economic details',
                  'Living situation and access to essentials',
                  <>
                    {selectField('Currently living alone?', 'livingAlone', [
                      'Yes',
                      'No',
                    ])}
                    {field('Source of livelihood', 'livelihood')}
                    {selectField(
                      'Financially dependent on others?',
                      'financiallyDependent',
                      ['Yes', 'No']
                    )}
                    {field('Who provides support?', 'supportProvider')}
                    {selectField('Access to clean water', 'cleanWater', [
                      'Yes',
                      'No',
                    ])}
                    {selectField('Access to electricity', 'electricity', [
                      'Yes',
                      'No',
                    ])}
                    {selectField('Food access', 'foodAccess', [
                      'Regularly',
                      'Sometimes',
                      'Rarely',
                    ])}
                    {selectField('Transportation access', 'transportation', [
                      'Yes',
                      'No',
                    ])}
                  </>
                )}
                <div className="form-section">
                  <div className="form-section-title">
                    <div>
                      <h3>Needs assessment</h3>
                      <p>
                        Select all areas where this beneficiary may need
                        support.
                      </p>
                    </div>
                  </div>
                  <div className="check-grid">
                    {needOptions.map(n => (
                      <label className="check-option" key={n}>
                        <input
                          type="checkbox"
                          checked={(form.needs || []).includes(n)}
                          onChange={e =>
                            setForm(p => ({
                              ...p,
                              needs: e.target.checked
                                ? [...(p.needs || []), n]
                                : (p.needs || []).filter(
                                    (x: string) => x !== n
                                  ),
                            }))
                          }
                        />
                        <span>{n}</span>
                      </label>
                    ))}
                  </div>
                  {field('Other support need', 'otherNeed')}
                </div>
              </div>
              <div className="modal-footer">
                <span>Fields marked * are required</span>
                <button
                  type="button"
                  className="outline-btn"
                  onClick={() => setShowBeneficiary(false)}
                >
                  Cancel
                </button>
                <button className="primary-btn" disabled={saving}>
                  {saving ? (
                    'Saving…'
                  ) : (
                    <>
                      <Check size={16} /> {editingBeneficiaryId ? 'Save changes' : 'Save beneficiary'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showDistribution && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) { setShowDistribution(false); setEditingDistributionId(null); }
          }}
        >
          <div className="modal">
            <div className="modal-header">
              <div>
                <span className="eyebrow">SUPPORT HANDOVER</span>
                <h2>{editingDistributionId ? 'Edit distribution record' : 'Record a distribution'}</h2>
                <p>{editingDistributionId ? 'Update the support handover details below.' : 'Document the support item provided to a beneficiary.'}</p>
              </div>
              <button
                className="icon-btn"
                onClick={() => { setShowDistribution(false); setEditingDistributionId(null); }}
              >
                <X size={19} />
              </button>
            </div>
            <form onSubmit={saveDistribution}>
              <div className="modal-body">
                <div className="form-grid">
                  <label className="field full-field">
                    <span>Beneficiary *</span>
                    <select
                      value={distForm.beneficiaryId || ''}
                      onChange={e =>
                        setDistForm(p => ({
                          ...p,
                          beneficiaryId: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select beneficiary…</option>
                      {beneficiaries.map(b => (
                        <option value={b.id} key={b.id}>
                          {b.fullName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field full-field">
                    <span>Item(s) distributed *</span>
                    <select
                      value={distForm.item || ''}
                      onChange={e =>
                        setDistForm(p => ({ ...p, item: e.target.value }))
                      }
                    >
                      <option value="">Choose an item…</option>
                      {[
                        'Food',
                        'Medicine',
                        'Clothing',
                        'Hygiene items',
                        'Mobility aid',
                        'Financial aid',
                        'Shelter / housing',
                        'Other',
                      ].map(x => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Quantity given *</span>
                    <input
                      value={distForm.quantity || ''}
                      onChange={e =>
                        setDistForm(p => ({ ...p, quantity: e.target.value }))
                      }
                      placeholder="e.g. 1 pack, 5 kg"
                    />
                  </label>
                  <label className="field">
                    <span>Priority level</span>
                    <select
                      value={distForm.priority || 'Medium'}
                      onChange={e =>
                        setDistForm(p => ({ ...p, priority: e.target.value }))
                      }
                    >
                      {['High', 'Medium', 'Low'].map(x => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Date of collection</span>
                    <input
                      type="date"
                      value={distForm.date || ''}
                      onChange={e =>
                        setDistForm(p => ({ ...p, date: e.target.value }))
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Distributed by</span>
                    <input
                      value={distForm.distributedBy || ''}
                      onChange={e =>
                        setDistForm(p => ({
                          ...p,
                          distributedBy: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Verified by</span>
                    <input
                      value={distForm.verifiedBy || ''}
                      onChange={e =>
                        setDistForm(p => ({ ...p, verifiedBy: e.target.value }))
                      }
                    />
                  </label>
                  <label className="field full-field">
                    <span>Remarks (optional)</span>
                    <textarea
                      rows={3}
                      value={distForm.remarks || ''}
                      onChange={e =>
                        setDistForm(p => ({ ...p, remarks: e.target.value }))
                      }
                    />
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <span>Keep quantities clear and consistent</span>
                <button
                  type="button"
                  className="outline-btn"
                  onClick={() => { setShowDistribution(false); setEditingDistributionId(null); }}
                >
                  Cancel
                </button>
                <button className="primary-btn" disabled={saving}>
                  {saving ? (
                    'Saving…'
                  ) : (
                    <>
                      <Check size={16} /> {editingDistributionId ? 'Save changes' : 'Save record'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {selectedNeedCategory && (
        <div className="modal-backdrop profile-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedNeedCategory(null); }}>
          <section className="modal profile-modal need-beneficiaries-modal" role="dialog" aria-modal="true" aria-label={`${selectedNeedCategory} beneficiaries`}>
            <div className="profile-hero"><button className="icon-btn profile-close" onClick={() => setSelectedNeedCategory(null)}><X size={19}/></button><span className="eyebrow">SUPPORT NEED CATEGORY</span><h2>{selectedNeedCategory}</h2><p>{matchingNeedBeneficiaries.length} beneficiary profiles match this category.</p></div>
            <div className="profile-detail-body">{matchingNeedBeneficiaries.length ? <div className="need-beneficiary-list">{matchingNeedBeneficiaries.map(b => <button className="need-beneficiary-row" key={b.id} onClick={() => { setSelectedNeedCategory(null); setSelected(b); }}><span className="mini-avatar">{b.fullName.slice(0,1).toUpperCase()}</span><span><strong>{b.fullName}</strong><small>{b.phone || 'No phone recorded'} · {b.address || b.residence || 'Location not recorded'}</small></span><ArrowUpRight size={16}/></button>)}</div> : <p className="profile-no-history">No beneficiaries are currently recorded in this category.</p>}</div>
            <div className="profile-footer"><span>Only beneficiaries with this need selected are shown.</span><button className="outline-btn" onClick={() => setSelectedNeedCategory(null)}>Close</button></div>
          </section>
        </div>
      )}
      {selectedDistribution && (() => { const b = beneficiaries.find(x => x.id === selectedDistribution.beneficiaryId); return (
        <div className="modal-backdrop profile-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedDistribution(null); }}>
          <section className="modal profile-modal" role="dialog" aria-modal="true" aria-label="Distribution details">
            <div className="profile-hero"><button className="icon-btn profile-close" onClick={() => setSelectedDistribution(null)}><X size={19}/></button><div className="profile-identity"><div className="profile-avatar-large">{b?.photoUrl ? <img src={b.photoUrl} alt={b.fullName}/> : (selectedDistribution.beneficiaryName || '?').slice(0,1).toUpperCase()}</div><div><span className="eyebrow">DISTRIBUTION RECORD</span><h2>{selectedDistribution.beneficiaryName || b?.fullName || 'Beneficiary'}</h2><p>{selectedDistribution.id.slice(0,8).toUpperCase()} · {selectedDistribution.date}</p></div></div><div className="profile-actions"><button className="outline-btn profile-edit" onClick={() => beginDistributionEdit(selectedDistribution)}><Pencil size={15}/> Edit distribution</button><button className="danger-btn" disabled={saving} onClick={deleteDistribution}><Trash2 size={15}/> Delete distribution</button></div></div>
            <div className="profile-detail-body"><div className="profile-section-heading"><h3>Support delivered</h3><span>HANDOVER DETAILS</span></div><div className="profile-detail-grid">{[['Item(s) distributed',selectedDistribution.item],['Quantity given',selectedDistribution.quantity],['Date of collection',selectedDistribution.date],['Priority level',selectedDistribution.priority],['Distributed by',selectedDistribution.distributedBy],['Verified by',selectedDistribution.verifiedBy],['Remarks',selectedDistribution.remarks]].map(([label,value]) => <div className="profile-detail-item" key={label}><span>{label}</span><strong>{value || 'Not provided'}</strong></div>)}</div><div className="profile-section-heading"><h3>Beneficiary information</h3><span>RECIPIENT</span></div><div className="profile-detail-grid">{[['Phone number',b?.phone],['Age',b?.age],['Gender',b?.gender],['Address',b?.address || b?.residence],['Support needs',(b?.needs || []).join(', ')],['Beneficiary ID',b?.id]].map(([label,value]) => <div className="profile-detail-item" key={label}><span>{label}</span><strong>{value || 'Not provided'}</strong></div>)}</div></div>
            <div className="profile-footer"><span>Distribution record · Changes are saved to the office register.</span><button className="outline-btn" onClick={() => setSelectedDistribution(null)}>Close</button></div>
          </section>
        </div>
      ); })()}
      {selected && (
        <div className="modal-backdrop profile-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}>
          <section className="modal profile-modal" role="dialog" aria-modal="true" aria-label={`${selected.fullName} beneficiary details`}>
            <div className="profile-hero">
              <button className="icon-btn profile-close" onClick={() => setSelected(null)} aria-label="Close beneficiary details"><X size={19} /></button>
              <div className="profile-identity"><div className="profile-avatar-large">{selected.photoUrl ? <img src={selected.photoUrl} alt={`${selected.fullName} beneficiary`} /> : (selected.fullName || '?').slice(0, 1).toUpperCase()}</div><div><span className="eyebrow">BENEFICIARY PROFILE</span><h2>{selected.fullName}</h2><p>{selected.id.slice(0, 8).toUpperCase()} · {selected.gender || 'Gender not recorded'} · {selected.age ? `${selected.age} years` : 'Age not recorded'}</p></div></div>
              <div className="profile-actions"><button className="outline-btn profile-edit" onClick={() => beginBeneficiaryEdit(selected)}><Pencil size={15} /> Edit details</button><button className="danger-btn" onClick={deleteBeneficiary} disabled={saving}><Trash2 size={15} /> {saving ? 'Working…' : 'Delete beneficiary'}</button></div>
            </div>
            <div className="profile-detail-body">
              <div className="profile-section-heading"><h3>Personal information</h3><span>IDENTITY & CONTACT</span></div>
              <div className="profile-detail-grid">{[['Date of birth', selected.dob], ['Marital status', selected.maritalStatus], ['Nationality', selected.nationality], ['State of origin', selected.stateOfOrigin], ['Local government area', selected.lga], ['Home address', selected.address], ['Current residence', selected.residence], ['Phone number', selected.phone], ['Next of kin / contact', selected.nextOfKin], ['Next of kin phone', selected.nextOfKinPhone]].map(([label,value]) => <div className="profile-detail-item" key={label}><span>{label}</span><strong>{value || 'Not provided'}</strong></div>)}</div>
              <div className="profile-section-heading"><h3>Bank details</h3><span>PAYMENT INFORMATION</span></div>
              <div className="profile-detail-grid">{[['Account name', selected.bankAccountName], ['Bank name', selected.bankName], ['Account number', selected.bankAccountNumber]].map(([label,value]) => <div className="profile-detail-item" key={label}><span>{label}</span><strong>{value || 'Not provided'}</strong></div>)}</div>
              <div className="profile-section-heading"><h3>Payment status</h3><span>SETTLEMENT TRACKING</span></div>
              <div className="profile-detail-grid"><div className="profile-detail-item"><span>Current status</span><strong>{selected.paymentStatus || 'Pending'}</strong></div></div>
              <div className="profile-section-heading"><h3>Office action & comments</h3><span>FOLLOW-UP NOTES</span></div>
              <div className="profile-detail-grid">{[['Action / follow-up', selected.action], ['Comment / office note', selected.comment]].map(([label,value]) => <div className="profile-detail-item" key={label}><span>{label}</span><strong>{value || 'No note recorded'}</strong></div>)}</div>
              <div className="profile-section-heading"><h3>Health & care</h3><span>WELLBEING</span></div>
              <div className="profile-detail-grid">{[['Known health conditions', selected.healthConditions], ['Medication', selected.medications], ['Disability', selected.disability], ['Medical supervision', selected.medicalSupervision]].map(([label,value]) => <div className="profile-detail-item" key={label}><span>{label}</span><strong>{value || 'Not provided'}</strong></div>)}</div>
              <div className="profile-section-heading"><h3>Living situation</h3><span>SOCIO-ECONOMIC</span></div>
              <div className="profile-detail-grid">{[['Living alone', selected.livingAlone], ['Source of livelihood', selected.livelihood], ['Financially dependent', selected.financiallyDependent], ['Support provider', selected.supportProvider], ['Clean water', selected.cleanWater], ['Electricity', selected.electricity], ['Food access', selected.foodAccess], ['Transportation', selected.transportation]].map(([label,value]) => <div className="profile-detail-item" key={label}><span>{label}</span><strong>{value || 'Not provided'}</strong></div>)}</div>
              <div className="profile-section-heading"><h3>Identified support needs</h3><span>NEEDS ASSESSMENT</span></div>
              <div className="profile-tag-list">{(selected.needs || []).length ? selected.needs?.map(n => <span key={n}>{n}</span>) : <em>No needs recorded</em>}{selected.otherNeed && <span>{selected.otherNeed}</span>}</div>
              <div className="profile-section-heading"><h3>Distribution history</h3><span>SUPPORT RECEIVED</span></div>
              {distributions.filter(d => d.beneficiaryId === selected.id).length ? <div className="table-wrap profile-history"><table><thead><tr><th>ITEM</th><th>QUANTITY</th><th>DATE</th><th>PRIORITY</th></tr></thead><tbody>{distributions.filter(d => d.beneficiaryId === selected.id).sort((a,b) => (b.date || '').localeCompare(a.date || '')).map(d => <tr key={d.id}><td>{d.item}</td><td>{d.quantity}</td><td>{d.date}</td><td><span className={`priority ${(d.priority || 'Medium').toLowerCase()}`}>{d.priority || 'Medium'}</span></td></tr>)}</tbody></table></div> : <p className="profile-no-history">No distributions recorded for this beneficiary yet.</p>}
            </div>
            <div className="profile-footer"><span>Foundation office record · Keep beneficiary information confidential.</span><button className="outline-btn" onClick={() => setSelected(null)}>Close profile</button></div>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
