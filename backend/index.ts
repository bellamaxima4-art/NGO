import { router, json, error, db, storage, email, isEmailError, requireAuth, requireRole, roles, isRoleError } from '@appdeploy/sdk';

type Beneficiary = Record<string, unknown> & {
  id?: string;
  fullName: string;
  needs?: string[];
};
type Distribution = Record<string, unknown> & {
  id?: string;
  beneficiaryId: string;
  item: string;
  quantity: string;
};

function tableName(prefix: string) {
  return prefix + '_office_workspace';
}

async function readAll<T extends Record<string, unknown>>(table: string): Promise<T[]> {
  const records: T[] = [];
  let nextToken: string | undefined;
  let pages = 0;
  do {
    const page = await db.list<T>(table, { limit: 100, nextToken, appdeploy_system_id: true });
    records.push(...page.items.filter(Boolean));
    nextToken = page.nextToken;
    pages += 1;
  } while (nextToken && pages < 1000);
  return records;
}

async function buildReportSummary() {
  const [beneficiaries, distributions] = await Promise.all([
    readAll<Beneficiary>(tableName('beneficiaries')),
    readAll<Distribution & Record<string, unknown>>(tableName('distributions')),
  ]);
  const year = new Date().getFullYear();
  const monthly = Array.from({ length: 12 }, (_, index) => {
    const count = distributions.filter(record => {
      const date = new Date(String(record.date || ''));
      return !Number.isNaN(date.getTime()) && date.getFullYear() === year && date.getMonth() === index;
    }).length;
    return { month: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][index], count };
  });
  const needNames = ['Healthcare','Food supplies','Clothing','Shelter / Housing','Companionship / Visitation','Financial assistance','Mobility aids','Hygiene items'];
  const needs = needNames.map(name => ({ name, count: beneficiaries.filter(person => Array.isArray(person.needs) && person.needs.includes(name)).length })).sort((a,b) => b.count-a.count);
  const priority = ['High','Medium','Low'].map(name => ({ name, count: distributions.filter(record => record.priority === name).length }));
  return {
    generatedAt: new Date().toISOString(), year,
    totalBeneficiaries: beneficiaries.length, totalDistributions: distributions.length,
    female: beneficiaries.filter(person => person.gender === 'Female').length,
    male: beneficiaries.filter(person => person.gender === 'Male').length,
    otherGender: beneficiaries.filter(person => person.gender && person.gender !== 'Female' && person.gender !== 'Male').length,
    livingAlone: beneficiaries.filter(person => person.livingAlone === 'Yes').length,
    settled: beneficiaries.filter(person => person.paymentStatus === 'Settled').length,
    pending: beneficiaries.filter(person => (person.paymentStatus || 'Pending') === 'Pending').length,
    monthly, needs, priority,
  };
}

async function isStaffActor() {
  const assignment = await roles.get();
  return assignment?.role === 'staff';
}

async function createChangeRequest(ctx: any, request: {
  entityType: 'beneficiary' | 'distribution';
  entityId: string;
  action: 'update' | 'delete' | 'photo';
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}) {
  const [id] = await db.add('foundation_change_requests', [{
    ...request,
    status: 'pending',
    requesterId: ctx.user!.userId,
    requesterName: ctx.user!.name || ctx.user!.email || 'Team staff',
    requesterEmail: ctx.user!.email || '',
    createdAt: new Date().toISOString(),
  }]);
  if (!id) throw new Error('Could not submit this change for approval.');
  return id;
}

export const handler = router({
  'GET /api/me': [requireAuth(), async ctx => {
    const assignment = await roles.get();
    return json({ userId: ctx.user!.userId, email: ctx.user!.email || null, name: ctx.user!.name || null, role: assignment?.role || null });
  }],
  'GET /api/team': [requireAuth(), requireRole('staff'), async () => {
    const team = await roles.list();
    const members = Array.isArray(team.members) ? team.members : [];
    const presencePage = await db.list<{ id: string; lastSeenAt: string }>('foundation_team_presence', { limit: 200 });
    const presenceByUser = new Map(presencePage.items.map(item => [item.id, item.lastSeenAt]));
    const now = Date.now();
    return json({
      ...team,
      members: members.map(member => {
        const lastSeenAt = presenceByUser.get(member.userId) || null;
        const seenTime = lastSeenAt ? new Date(lastSeenAt).getTime() : 0;
        return {
          ...member,
          lastSeenAt,
          online: Boolean(seenTime && now - seenTime <= 120000),
        };
      }),
    });
  }],
  'POST /api/team/presence': [requireAuth(), requireRole('staff'), async ctx => {
    const userId = ctx.user!.userId;
    const lastSeenAt = new Date().toISOString();
    try {
      const [created] = await db.tx.add('foundation_team_presence', [{ id: userId, lastSeenAt }]);
      if (!created) {
        const [updated] = await db.tx.update('foundation_team_presence', [{
          id: userId,
          record: { lastSeenAt },
        }], { patch: true });
        if (!updated) return error('Unable to update online status.', 500);
      }
      return json({ online: true, lastSeenAt });
    } catch (err) {
      console.error('Team presence update failed', err);
      return error('Unable to update online status.', 500);
    }
  }],
  'PUT /api/team/:userId': [requireAuth(), requireRole('admin'), async ctx => {
    const role = String((ctx.body as { role?: string })?.role || '');
    if (!['admin', 'staff'].includes(role)) return error('Choose a valid team position.', 400);
    try {
      const updated = await roles.assign({ userId: ctx.params.userId, role });
      if (!updated) return error('Team member was not found or could not be updated.', 404);
      return json({ userId: ctx.params.userId, ...updated });
    } catch (err) {
      if (isRoleError(err)) return error(err.code, 400);
      console.error('Team member role update failed', err);
      return error('Unable to update this team member. Please try again.', 500);
    }
  }],
  'DELETE /api/team/:userId': [requireAuth(), requireRole('admin'), async ctx => {
    if (ctx.params.userId === ctx.user!.userId) return error('You cannot remove your own team access.', 400);
    try {
      await roles.remove({ userId: ctx.params.userId });
      return json({ removed: true, userId: ctx.params.userId });
    } catch (err) {
      if (isRoleError(err)) return error(err.code, 400);
      console.error('Team member removal failed', err);
      return error('Unable to remove this team member. Please try again.', 500);
    }
  }],
  'POST /api/team/invite': [requireAuth(), requireRole('admin'), async ctx => {
    const body = ctx.body as { email?: string; role?: string };
    const recipient = String(body?.email || '').trim().toLowerCase();
    const role = String(body?.role || 'staff');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) return error('Enter a valid email address.', 400);
    if (!['admin','staff'].includes(role)) return error('Choose Admin or Staff.', 400);
    try {
      const invitation = await roles.invite({ email: recipient, role, joinPath: '#/join' });
      // Keep the intended recipient beside the opaque invite code so the join screen
      // can identify the correct account before the recipient signs in.
      try {
        const [savedInvite] = await db.tx.add('foundation_team_invites', [{
          id: invitation.code,
          email: recipient,
          role,
          createdAt: new Date().toISOString(),
        }]);
        if (!savedInvite) console.warn('Could not save recipient details for team invitation', invitation.code);
      } catch (saveError) {
        console.warn('Could not save recipient details for team invitation', saveError);
      }
      return json({ email: recipient, role, emailed: invitation.emailed, joinUrl: invitation.emailed ? null : invitation.joinUrl });
    } catch (err) {
      if (isRoleError(err)) return error(err.code, 403);
      console.error('Team invitation failed', err);
      return error('Unable to invite this team member. Please try again.', 500);
    }
  }],
  'GET /api/team/invites/:code': [async ctx => {
    const code = String(ctx.params.code || '');
    if (!code || code.length > 256) return error('Invitation code is invalid.', 400);
    try {
      const [invite] = await db.get<{ email: string; role: string }>('foundation_team_invites', [code]);
      if (!invite?.email) return error('Recipient details are unavailable for this invitation. Ask the administrator to resend it.', 404);
      return json({ email: invite.email, role: invite.role || 'staff' });
    } catch (err) {
      console.error('Could not resolve team invitation recipient', err);
      return error('Unable to verify the invitation recipient. Please retry.', 500);
    }
  }],
  'POST /api/team/join': [requireAuth(), async ctx => {
    const code = String((ctx.body as { code?: string })?.code || '');
    if (!code) return error('Invitation code is missing.', 400);
    try {
      return json({ role: await roles.acceptInvite({ code }) });
    } catch (err) {
      if (isRoleError(err)) return error(err.code, 400);
      console.error('Team invitation acceptance failed', err);
      return error('Unable to accept this invitation. Please contact the administrator.', 500);
    }
  }],
  'GET /api/reports/summary': [requireAuth(), requireRole('staff'), async () => {
    try { return json(await buildReportSummary()); }
    catch (err) { console.error('Failed to build report summary', err); return error('Unable to prepare the full report.', 500); }
  }],
  'POST /api/reports/email': [requireAuth(), requireRole('admin'), async ctx => {
    try {
      const requested = (ctx.body as { recipients?: string[] })?.recipients;
      const recipientIds = Array.isArray(requested) ? [...new Set(requested.filter(id => typeof id === 'string'))] : [];
      if (!recipientIds.length || recipientIds.length > 20) return error('Select between 1 and 20 team members.', 400);
      const team = await roles.list();
      const recipients = team.members.filter(member => recipientIds.includes(member.userId));
      if (recipients.length !== recipientIds.length) return error('One or more selected recipients are not active foundation team members.', 400);
      const summary = await buildReportSummary();
      const [reportId] = await db.add('foundation_report_email_log', [{
        reportType: 'Foundation summary', createdAt: summary.generatedAt,
        beneficiaryCount: summary.totalBeneficiaries, distributionCount: summary.totalDistributions,
        recipientUserIds: recipientIds,
      }]);
      if (!reportId) return error('Could not prepare the report email. Please try again.', 500);
      const rows = [
        { label: 'Report generated', value: new Date(summary.generatedAt).toLocaleString('en-GB', { timeZone: 'Africa/Lagos' }) },
        { label: 'Total beneficiaries', value: String(summary.totalBeneficiaries) },
        { label: 'Female / male / other', value: summary.female + ' / ' + summary.male + ' / ' + summary.otherGender },
        { label: 'Living alone', value: String(summary.livingAlone) },
        { label: 'Settled', value: String(summary.settled) },
        { label: 'Pending', value: String(summary.pending) },
        { label: 'Total distributions', value: String(summary.totalDistributions) },
        { label: 'Distributions in ' + summary.year, value: String(summary.monthly.reduce((total, item) => total + item.count, 0)) },
        ...summary.priority.map(item => ({ label: item.name + ' priority distributions', value: String(item.count) })),
        ...summary.needs.slice(0, 5).map(item => ({ label: 'Need: ' + item.name, value: String(item.count) })),
      ];
      const results = await Promise.all(recipients.map(async member => {
        try {
          const sent = await email.sendToUser({
            userId: member.userId,
            subject: 'Timi Precious Foundation Hub — Report summary',
            heading: 'Foundation activity report',
            paragraphs: [
              'A full summary has been generated from all saved foundation records.',
              'Personal and bank details are intentionally excluded. Open the reports page for the full charts and printable report.',
            ],
            rows,
            button: { label: 'Open foundation reports', url: 'https://timi-precious-foundation-hub-zrpua4.v2.appdeploy.ai/#reports' },
            idempotencyKey: 'foundation-report:' + reportId + ':' + member.userId,
          });
          return { userId: member.userId, email: member.email, sent: true, status: sent.status };
        } catch (sendError) {
          console.warn('Foundation report email skipped', isEmailError(sendError) ? sendError.code : sendError);
          return { userId: member.userId, email: member.email, sent: false };
        }
      }));
      return json({ sent: results.filter(item => item.sent).length, failed: results.filter(item => !item.sent).length, results });
    } catch (err) {
      console.error('Failed to send foundation report email', err);
      return error('Unable to send the report email. Please try again.', 500);
    }
  }],
  'POST /api/demo-seed': [requireAuth(), requireRole('admin'), async () => {
    try {
      const [oldB,oldD]=await Promise.all([db.list<Beneficiary>(tableName('beneficiaries'),{limit:100}),db.list<Distribution>(tableName('distributions'),{limit:100})]);
      if(oldB.items.length||oldD.items.length) return error('Demo data can only be loaded into an empty workspace. Existing records were left untouched.',409);
      const people: Beneficiary[]=[
        {fullName:'DEMO · Amina Yusuf',gender:'Female',age:'72',phone:'08030000001',address:'Oke Ila, Ado-Ekiti',dob:'1954-03-18',maritalStatus:'Widowed',nationality:'Nigerian',stateOfOrigin:'Ekiti',lga:'Ado',nextOfKin:'Zainab Yusuf',nextOfKinPhone:'08030000101',livingAlone:'No',healthConditions:'Hypertension',medications:'Blood pressure medication',medicalSupervision:'Monthly clinic review',livelihood:'Petty trading',financiallyDependent:'Partly',supportProvider:'Daughter',cleanWater:'Yes',electricity:'Yes',foodAccess:'Sometimes',transportation:'Public transport',needs:['Healthcare','Food supplies','Companionship / Visitation'],isDemo:true},
        {fullName:'DEMO · Samuel Adekunle',gender:'Male',age:'68',phone:'08030000002',address:'Basiri, Ado-Ekiti',dob:'1958-07-09',maritalStatus:'Married',nationality:'Nigerian',stateOfOrigin:'Ondo',lga:'Akure South',nextOfKin:'Bisi Adekunle',nextOfKinPhone:'08030000102',livingAlone:'No',healthConditions:'Arthritis',medications:'Pain relief as prescribed',livelihood:'Retired artisan',financiallyDependent:'Yes',supportProvider:'Spouse',cleanWater:'Yes',electricity:'No',foodAccess:'Sometimes',transportation:'Needs assistance',needs:['Healthcare','Shelter / Housing','Companionship / Visitation'],isDemo:true},
        {fullName:'DEMO · Grace Oladipo',gender:'Female',age:'54',phone:'08030000003',address:'Ijigbo, Ado-Ekiti',dob:'1972-01-24',maritalStatus:'Single',nationality:'Nigerian',stateOfOrigin:'Ekiti',lga:'Irepodun/Ifelodun',nextOfKin:'Tunde Oladipo',nextOfKinPhone:'08030000103',livelihood:'Market vendor',financiallyDependent:'No',supportProvider:'Self',cleanWater:'Yes',electricity:'Yes',foodAccess:'Limited',transportation:'Public transport',needs:['Food supplies','Clothing','Financial assistance'],isDemo:true},
        {fullName:'DEMO · Peter Adebayo',gender:'Male',age:'61',phone:'08030000004',address:'Ajilosun, Ado-Ekiti',dob:'1965-09-02',maritalStatus:'Married',nationality:'Nigerian',stateOfOrigin:'Osun',lga:'Ilesa West',nextOfKin:'Morenike Adebayo',nextOfKinPhone:'08030000104',disability:'Mobility impairment',healthConditions:'Type 2 diabetes',medications:'Prescribed diabetes medication',medicalSupervision:'Quarterly review',livingAlone:'No',livelihood:'Currently unemployed',financiallyDependent:'Yes',supportProvider:'Brother',cleanWater:'Yes',electricity:'Yes',foodAccess:'Sometimes',transportation:'Wheelchair access required',needs:['Mobility aids','Healthcare','Hygiene items'],isDemo:true},
        {fullName:'DEMO · Esther Bamidele',gender:'Female',age:'79',phone:'08030000005',address:'Ereguru, Ado-Ekiti',dob:'1947-05-11',maritalStatus:'Widowed',nationality:'Nigerian',stateOfOrigin:'Ekiti',lga:'Ado',nextOfKin:'Kemi Bamidele',nextOfKinPhone:'08030000105',livingAlone:'Yes',healthConditions:'Reduced vision and hypertension',medications:'Medication reminders required',medicalSupervision:'Needs regular follow-up',livelihood:'No current income',financiallyDependent:'Yes',supportProvider:'Neighbour',cleanWater:'No',electricity:'No',foodAccess:'Limited',transportation:'Needs assistance',needs:['Food supplies','Shelter / Housing','Healthcare','Hygiene items'],isDemo:true},
        {fullName:'DEMO · David Ojo',gender:'Male',age:'47',phone:'08030000006',address:'Atikankan, Ado-Ekiti',dob:'1979-11-30',maritalStatus:'Single',nationality:'Nigerian',stateOfOrigin:'Kogi',lga:'Lokoja',nextOfKin:'Ruth Ojo',nextOfKinPhone:'08030000106',disability:'Visual impairment',healthConditions:'No known chronic condition',livelihood:'Small-scale phone repairs',financiallyDependent:'Partly',supportProvider:'Sister',cleanWater:'Yes',electricity:'Yes',foodAccess:'Adequate',transportation:'Public transport',needs:['Mobility aids','Financial assistance','Clothing'],isDemo:true},
        {fullName:'DEMO · Fatima Bello',gender:'Female',age:'63',phone:'08030000007',address:'Odo Ado, Ado-Ekiti',dob:'1963-02-14',maritalStatus:'Divorced',nationality:'Nigerian',stateOfOrigin:'Kwara',lga:'Ilorin West',nextOfKin:'Sadiq Bello',nextOfKinPhone:'08030000107',healthConditions:'Chronic back pain',livingAlone:'Yes',livelihood:'Food seller',financiallyDependent:'Partly',cleanWater:'Yes',electricity:'No',foodAccess:'Sometimes',transportation:'Public transport',needs:['Healthcare','Food supplies','Shelter / Housing'],isDemo:true},
        {fullName:'DEMO · Joseph Nwosu',gender:'Male',age:'58',phone:'08030000008',address:'Irona, Ado-Ekiti',dob:'1968-06-21',maritalStatus:'Married',nationality:'Nigerian',stateOfOrigin:'Anambra',lga:'Awka South',nextOfKin:'Ngozi Nwosu',nextOfKinPhone:'08030000108',disability:'Hearing impairment',livelihood:'Casual labourer',financiallyDependent:'Yes',supportProvider:'Spouse',cleanWater:'No',electricity:'Yes',foodAccess:'Limited',transportation:'Public transport',needs:['Healthcare','Clothing','Financial assistance'],isDemo:true},
        {fullName:'DEMO · Beatrice Akinola',gender:'Female',age:'70',phone:'08030000009',address:'Ijero Road, Ado-Ekiti',dob:'1956-10-05',maritalStatus:'Widowed',nationality:'Nigerian',stateOfOrigin:'Ekiti',lga:'Ijero',nextOfKin:'Femi Akinola',nextOfKinPhone:'08030000109',livingAlone:'Yes',healthConditions:'Arthritis',livelihood:'No current income',financiallyDependent:'Yes',supportProvider:'Church community',cleanWater:'Yes',electricity:'Yes',foodAccess:'Sometimes',transportation:'Needs assistance',needs:['Companionship / Visitation','Food supplies','Healthcare'],isDemo:true},
        {fullName:'DEMO · Michael Okafor',gender:'Male',age:'39',phone:'08030000010',address:'Ureje, Ado-Ekiti',dob:'1987-08-16',maritalStatus:'Married',nationality:'Nigerian',stateOfOrigin:'Imo',lga:'Owerri Municipal',nextOfKin:'Chika Okafor',nextOfKinPhone:'08030000110',disability:'Mobility impairment',healthConditions:'Recovering from injury',livelihood:'Unable to work temporarily',financiallyDependent:'Yes',supportProvider:'Wife',cleanWater:'Yes',electricity:'Yes',foodAccess:'Adequate',transportation:'Needs assistance',needs:['Mobility aids','Financial assistance','Healthcare'],isDemo:true}
      ];
      const ids=await db.add(tableName('beneficiaries'),people);
      if(ids.some(id=>!id)) return error('Could not create all demo beneficiary profiles.',500);
      const rows=[
        [0,'Food supplies','1 food pack','2026-12-02','High'],[0,'Healthcare','Medication support','2026-11-15','High'],
        [1,'Mobility aids','1 walking stick','2026-10-08','High'],[2,'Clothing','2 clothing packs','2026-12-01','Medium'],
        [3,'Healthcare','Clinic transport support','2026-08-14','Medium'],[4,'Food supplies','1 food pack','2026-11-05','High'],
        [4,'Hygiene items','1 hygiene kit','2026-07-19','Medium'],[5,'Mobility aids','Mobility assessment','2026-06-11','Medium'],
        [6,'Food supplies','2 food packs','2026-12-03','High'],[7,'Clothing','1 clothing pack','2026-10-22','Low'],
        [8,'Companionship / Visitation','Home welfare visit','2026-11-28','Medium'],[9,'Mobility aids','1 pair of crutches','2026-09-17','High'],
        [9,'Financial assistance','Transport stipend','2026-12-01','Medium'],[7,'Healthcare','Hearing assessment','2026-08-06','Medium']
      ];
      const records=rows.map(([i,item,quantity,date,priority])=>({beneficiaryId:ids[Number(i)],beneficiaryName:people[Number(i)].fullName,item,quantity,date,priority,distributedBy:'Demo Office Team',verifiedBy:'Demo Coordinator',remarks:'Fictional example record',isDemo:true}));
      const dids=await db.add(tableName('distributions'),records);
      if(dids.some(id=>!id)) return error('Some demo distributions could not be saved. Check the register.',500);
      return json({seeded:true,beneficiaries:ids.length,distributions:dids.length},201);
    } catch(err) { console.error(err); return error('Unable to load demo records.',500); }
  }],
  'GET /api/data': [
    requireAuth(), requireRole('staff'), async ctx => {
      try {
        const [beneficiaries, distributions] = await Promise.all([
          ctx.query.beneficiaryDone === 'true'
            ? Promise.resolve({ items: [] as any[], nextToken: undefined })
            : db.list<Beneficiary>(tableName('beneficiaries'), {
                limit: 100,
                nextToken: ctx.query.beneficiaryCursor || undefined,
                appdeploy_system_id: true,
              }),
          ctx.query.distributionDone === 'true'
            ? Promise.resolve({ items: [] as any[], nextToken: undefined })
            : db.list<Distribution>(tableName('distributions'), {
                limit: 100,
                nextToken: ctx.query.distributionCursor || undefined,
                appdeploy_system_id: true,
              }),
        ]);
        return json({
          beneficiaries: beneficiaries.items.filter(Boolean).map(item => ({
            ...item,
            id: item.__appdeploy_ddb_id,
          })),
          distributions: distributions.items.filter(Boolean).map(item => ({
            ...item,
            id: item.__appdeploy_ddb_id,
          })),
          beneficiaryNextToken: beneficiaries.nextToken || null,
          distributionNextToken: distributions.nextToken || null,
          beneficiaryPhotos: await (async () => {
            const paths = beneficiaries.items.filter(Boolean).map(item => (item as any).photoPath).filter((path): path is string => typeof path === 'string' && !!path);
            if (!paths.length) return {};
            const urls = await storage.url(paths);
            return Object.fromEntries(urls.map(item => [item.path, item.url]));
          })(),
        });
      } catch (err) {
        console.error('Failed to load foundation data', err);
        return error(
          'Unable to load foundation records. Please try again.',
          500
        );
      }
    },
  ],
  'GET /api/approvals': [requireAuth(), requireRole('admin'), async () => {
    const page = await db.list<Record<string, any>>('foundation_change_requests', { limit: 100, appdeploy_system_id: true });
    const requests = page.items.map(item => ({ ...item, id: item.__appdeploy_ddb_id || item.id }));
    requests.sort((a, b) => String((b as any).createdAt || '').localeCompare(String((a as any).createdAt || '')));
    return json({ requests, nextToken: page.nextToken || null });
  }],
  'POST /api/approvals/:id/decision': [requireAuth(), requireRole('admin'), async ctx => {
    const decision = String((ctx.body as { decision?: string })?.decision || '');
    if (!['approve', 'reject'].includes(decision)) return error('Choose approve or reject.', 400);
    try {
      const [request] = await db.get<Record<string, any>>('foundation_change_requests', [ctx.params.id], { consistent: true });
      if (!request) return error('This approval request no longer exists.', 404);
      if (request.status !== 'pending') return error('This request has already been reviewed.', 409);
      const assignment = await roles.get();
      const reviewedAt = new Date().toISOString();
      const reviewer = {
        status: decision === 'approve' ? 'approved' : 'rejected',
        reviewedAt,
        reviewedById: ctx.user!.userId,
        reviewedByName: ctx.user!.name || ctx.user!.email || 'Administrator',
        reviewedByEmail: ctx.user!.email || '',
        ...(decision === 'approve' ? {
          approvedAt: reviewedAt,
          approvedById: ctx.user!.userId,
          approvedByName: ctx.user!.name || ctx.user!.email || 'Administrator',
          approvedByEmail: ctx.user!.email || '',
          approverRole: assignment?.role || 'admin',
        } : {
          rejectedAt: reviewedAt,
          rejectedById: ctx.user!.userId,
          rejectedByName: ctx.user!.name || ctx.user!.email || 'Administrator',
          rejectedByEmail: ctx.user!.email || '',
        }),
      };
      const markReviewed = db.tx.update('foundation_change_requests', [{
        id: ctx.params.id,
        record: reviewer,
        if: { status: 'pending' },
      }], { patch: true });
      if (decision === 'reject') {
        await db.transact([markReviewed]);
        return json({ id: ctx.params.id, status: 'rejected', ...reviewer });
      }
      const table = tableName(request.entityType === 'beneficiary' ? 'beneficiaries' : 'distributions');
      let applyChange;
      if (request.action === 'delete') {
        applyChange = db.tx.delete(table, [request.entityId]);
      } else if (request.action === 'photo' && request.entityType === 'beneficiary') {
        applyChange = db.tx.update(table, [{
          id: request.entityId,
          record: { photoPath: request.after?.photoPath },
        }], { patch: true });
      } else {
        applyChange = db.tx.update(table, [{
          id: request.entityId,
          record: request.after || {},
        }], { patch: true });
      }
      await db.transact([applyChange, markReviewed]);
      return json({ id: ctx.params.id, status: 'approved', ...reviewer });
    } catch (err: any) {
      console.error('Approval decision failed', err);
      if (err?.code === 'AppDatabaseConditionFailed' || err?.code === 'AppDatabaseConflict') return error('This request was already processed by another administrator. Refresh the approvals list.', 409);
      return error('Unable to process this approval. Please try again.', 500);
    }
  }],
  'POST /api/beneficiaries': [
    requireAuth(), requireRole('staff'), async ctx => {
      const body = ctx.body as Record<string, unknown>;
      if (!body || typeof body.fullName !== 'string' || !body.fullName.trim()) {
        return error('Beneficiary full name is required.', 400);
      }
      try {
        const record = {
          ...body,
          fullName: body.fullName.trim(),
          createdAt: new Date().toISOString(),
        };
        const [id] = await db.add(
          tableName('beneficiaries'),
          [record]
        );
        if (!id) return error('Could not create beneficiary record.', 500);
        return json({ id, ...record }, 201);
      } catch (err) {
        console.error('Failed to create beneficiary', err);
        return error('Unable to save beneficiary. Please try again.', 500);
      }
    },
  ],
  'PUT /api/beneficiaries/:id': [
    requireAuth(), requireRole('staff'), async ctx => {
      const body = ctx.body as Record<string, unknown>;
      if (!body || typeof body.fullName !== 'string' || !body.fullName.trim()) return error('Beneficiary full name is required.', 400);
      try {
        const [existing] = await db.get<Beneficiary>(tableName('beneficiaries'), [ctx.params.id]);
        if (!existing) return error('Beneficiary record was not found.', 404);
        const updatedRecord = { ...body, fullName: body.fullName.trim() };
        if (await isStaffActor()) {
          const requestId = await createChangeRequest(ctx, {
            entityType: 'beneficiary', entityId: ctx.params.id, action: 'update',
            before: existing as Record<string, unknown>, after: updatedRecord,
          });
          return json({ id: ctx.params.id, pendingApproval: true, requestId, message: 'Your changes have been submitted for administrator approval.' }, 202);
        }
        const [updated] = await db.tx.update(tableName('beneficiaries'), [{ id: ctx.params.id, record: updatedRecord }], { patch: true });
        if (!updated) return error('Beneficiary record was not found or could not be updated.', 404);
        return json({ id: ctx.params.id, ...updatedRecord });
      } catch (err) { console.error('Failed to update beneficiary', err); return error('Unable to update beneficiary. Please try again.', 500); }
    },
  ],
  'POST /api/beneficiaries/:id/photo': [
    requireAuth(), requireRole('staff'), async ctx => {
      const body = ctx.body as { data?: string; contentType?: string };
      if (!body || typeof body.data !== 'string' || !body.data || body.data.length > 8_000_000) return error('A valid beneficiary photo is required (maximum 6 MB after compression).', 400);
      const contentType = body.contentType || 'image/jpeg';
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(contentType)) return error('Only JPG, PNG or WebP images are supported.', 400);
      const isStaff = await isStaffActor();
      const path = isStaff
        ? `beneficiary-photos/pending/${ctx.params.id}-${Date.now()}.${contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg'}`
        : `beneficiary-photos/${ctx.params.id}.${contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg'}`;
      try {
        const [ok] = await storage.write([{ path, content: body.data, contentType }]);
        if (!ok) return error('Photo upload failed. Please try again.', 500);
        if (isStaff) {
          const requestId = await createChangeRequest(ctx, {
            entityType: 'beneficiary', entityId: ctx.params.id, action: 'photo',
            after: { photoPath: path },
          });
          return json({ pendingApproval: true, requestId, message: 'Photo submitted for administrator approval.' }, 202);
        }
        const [updated] = await db.tx.update(tableName('beneficiaries'), [{ id: ctx.params.id, record: { photoPath: path } }], { patch: true });
        if (!updated) { await storage.delete([path]); return error('Beneficiary record was not found.', 404); }
        const [signed] = await storage.url([path]);
        return json({ photoPath: path, photoUrl: signed?.url || null });
      } catch (err) { console.error('Failed to save beneficiary photo', err); return error('Unable to save beneficiary photo. Please try again.', 500); }
    },
  ],
  'DELETE /api/beneficiaries/:id': [
    requireAuth(), requireRole('staff'), async ctx => {
      try {
        const [record] = await db.get<Beneficiary>(tableName('beneficiaries'), [ctx.params.id]);
        if (!record) return error('Beneficiary record was not found.', 404);
        if (await isStaffActor()) {
          const requestId = await createChangeRequest(ctx, {
            entityType: 'beneficiary', entityId: ctx.params.id, action: 'delete',
            before: record as Record<string, unknown>,
          });
          return json({ pendingApproval: true, requestId, message: 'Beneficiary deletion submitted for administrator approval.' }, 202);
        }
        const [deleted] = await db.delete(tableName('beneficiaries'), [ctx.params.id]);
        if (!deleted) return error('Beneficiary record could not be deleted.', 404);
        if (record.photoPath) await storage.delete([String(record.photoPath)]);
        return json({ deleted: true, id: ctx.params.id, distributionHistoryRetained: true });
      } catch (err) { console.error('Failed to delete beneficiary', err); return error('Unable to delete beneficiary. Please try again.', 500); }
    },
  ],
  'PUT /api/distributions/:id': [
    requireAuth(), requireRole('staff'), async ctx => {
      const body = ctx.body as Record<string, unknown>;
      if (!body || typeof body.beneficiaryId !== 'string' || !body.beneficiaryId || typeof body.item !== 'string' || !body.item.trim() || typeof body.quantity !== 'string' || !body.quantity.trim()) return error('Beneficiary, item and quantity are required.', 400);
      try {
        const [existing] = await db.get<Distribution & Record<string, unknown>>(tableName('distributions'), [ctx.params.id]);
        if (!existing) return error('Distribution record was not found.', 404);
        const updatedRecord = { ...body, item: body.item.trim(), quantity: body.quantity.trim() };
        if (await isStaffActor()) {
          const requestId = await createChangeRequest(ctx, {
            entityType: 'distribution', entityId: ctx.params.id, action: 'update',
            before: existing as Record<string, unknown>, after: updatedRecord,
          });
          return json({ id: ctx.params.id, pendingApproval: true, requestId, message: 'Your changes have been submitted for administrator approval.' }, 202);
        }
        const [updated] = await db.tx.update(tableName('distributions'), [{ id: ctx.params.id, record: updatedRecord }], { patch: true });
        if (!updated) return error('Distribution record was not found or could not be updated.', 404);
        return json({ id: ctx.params.id, ...updatedRecord });
      } catch (err) { console.error('Failed to update distribution', err); return error('Unable to update distribution. Please try again.', 500); }
    },
  ],
  'DELETE /api/distributions/:id': [
    requireAuth(), requireRole('staff'), async ctx => {
      try {
        const [existing] = await db.get<Distribution & Record<string, unknown>>(tableName('distributions'), [ctx.params.id]);
        if (!existing) return error('Distribution record was not found.', 404);
        if (await isStaffActor()) {
          const requestId = await createChangeRequest(ctx, {
            entityType: 'distribution', entityId: ctx.params.id, action: 'delete',
            before: existing as Record<string, unknown>,
          });
          return json({ pendingApproval: true, requestId, message: 'Distribution deletion submitted for administrator approval.' }, 202);
        }
        const [deleted] = await db.delete(tableName('distributions'), [ctx.params.id]);
        if (!deleted) return error('Distribution record could not be deleted.', 404);
        return json({ deleted: true, id: ctx.params.id });
      } catch (err) { console.error('Failed to delete distribution', err); return error('Unable to delete distribution. Please try again.', 500); }
    },
  ],
  'POST /api/distributions': [
    requireAuth(), requireRole('staff'), async ctx => {
      const body = ctx.body as Record<string, unknown>;
      if (
        !body ||
        typeof body.beneficiaryId !== 'string' ||
        !body.beneficiaryId ||
        typeof body.item !== 'string' ||
        !body.item.trim() ||
        typeof body.quantity !== 'string' ||
        !body.quantity.trim()
      ) {
        return error('Beneficiary, item and quantity are required.', 400);
      }
      try {
        const record = {
          ...body,
          item: body.item.trim(),
          quantity: body.quantity.trim(),
          createdAt: new Date().toISOString(),
        };
        const [id] = await db.add(
          tableName('distributions'),
          [record]
        );
        if (!id) return error('Could not create distribution record.', 500);
        return json({ id, ...record }, 201);
      } catch (err) {
        console.error('Failed to create distribution', err);
        return error('Unable to save distribution. Please try again.', 500);
      }
    },
  ],
});
