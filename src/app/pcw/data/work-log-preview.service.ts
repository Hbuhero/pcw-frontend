import {Injectable, computed, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {AppState} from '../../store';
import {StoreItemActions} from '../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../store/entities/store-item/store-item.selectors';
import {RentalEquipmentChoice, RentalPreview} from '../../store/entities/rental/rental.model';
import {
  WorkCategory,
  WorkLogAssignment,
  WorkLogDraft,
  WorkLogExpectedItem,
  WorkLogIncident,
  WorkLogRecord
} from '../../store/entities/work-log/work-log.model';

export class WorkLogPreviewError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export const darDate = (offset = 0): string => {
  const date = new Date(Date.now() + offset * 86400000);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Dar_es_Salaam',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const value = (type: string) => parts.find(part => part.type === type)?.value || '';
  return `${value('year')}-${value('month')}-${value('day')}`;
};
export const darTime = (): string => new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Dar_es_Salaam', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).format(new Date());

const operators = [
  {uid: 'operator-joseph', name: 'Joseph Mwakalinga'},
  {uid: 'operator-amina', name: 'Amina Mushi'},
  {uid: 'operator-moses', name: 'Moses Temba'},
  {uid: 'operator-rehema', name: 'Rehema Kato'},
  {uid: 'operator-daniel', name: 'Daniel Peter'},
];

function fixtureLogs(rentals: RentalPreview[]): WorkLogRecord[] {
  const row = (index: number) => rentals.find(rental => rental.uid === `preview-rental-${index}`);
  const create = (rental: RentalPreview, itemIndex: number, uid: string, date: string, mode: WorkLogRecord['mode'], operatorIndex: number,
                  category: WorkCategory, base: number, extension: number, extra: Partial<WorkLogRecord> = {}): WorkLogRecord => {
    const item = rental.items[itemIndex], operator = operators[operatorIndex];
    return {
      id: uid,
      uid,
      rentalUid: rental.uid,
      rentalReference: rental.reference,
      customerName: rental.customerName,
      itemUid: item.uid,
      originalEquipmentUid: item.equipmentUid,
      originalEquipmentCode: item.equipmentCode,
      actualEquipmentUid: item.equipmentUid,
      actualEquipmentCode: item.equipmentCode,
      operatorUid: operator.uid,
      operatorName: operator.name,
      workDate: date,
      mode,
      category,
      expectedCategory: null,
      actualMinutes: base,
      extensionMinutes: extension,
      expectedExtensionMinutes: 0,
      incidentUid: null,
      rootUid: null,
      expectedComplete: true,
      notes: '',
      status: mode === 'BREAKDOWN' ? 'INTERRUPTED' : mode === 'RESUME' ? 'RESUMED' : 'RECORDED',
      correctedAt: null,
      correctionActor: null,
      correctionReason: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1, ...extra
    };
  };
  const logs: WorkLogRecord[] = [];
  const r48 = row(1);
  if (r48) {
    logs.push(create(r48, 0, 'preview-log-048-root', darDate(-2), 'BREAKDOWN', 0, 'FULL_DAY', 165, 0,
      {
        expectedCategory: 'FULL_DAY',
        incidentUid: 'preview-breakdown-048',
        expectedComplete: false,
        notes: 'Hydraulic line failure halted planned excavation.'
      }));
    logs.push(create(r48, 0, 'preview-log-048-continuation', darDate(-1), 'RESUME', 1, 'FULL_DAY', 315, 0,
      {
        actualEquipmentUid: 'eq-ex022',
        actualEquipmentCode: 'EX-022',
        incidentUid: 'preview-breakdown-048',
        rootUid: 'preview-log-048-root',
        correctedAt: `${darDate(-1)}T15:20:00+03:00`,
        correctionActor: 'Operations lead',
        correctionReason: 'Corrected actual machine after replacement handover.'
      }));
    logs.push(create(r48, 1, 'preview-log-048-backhoe', darDate(-1), 'NORMAL', 2, 'FULL_DAY', 480, 0));
  }
  const r47 = row(2);
  if (r47) logs.push(create(r47, 0, 'preview-log-047-root', darDate(-1), 'BREAKDOWN', 0, 'FULL_DAY', 0, 0,
    {
      expectedCategory: 'FULL_DAY',
      incidentUid: 'preview-breakdown-047',
      expectedComplete: false,
      notes: 'Starter fault before shift began.'
    }));
  const r46 = row(3);
  if (r46) logs.push(create(r46, 0, 'preview-log-046', darDate(-1), 'NORMAL', 3, 'FULL_DAY', 450, 90));
  const r45 = row(4);
  if (r45) r45.items.forEach((_, index) => logs.push(create(r45, index, `preview-log-045-${index}`, darDate(), 'NORMAL', index % 2 ? 3 : 4, 'FULL_DAY', 480, 0)));
  for (const index of [6, 7, 8]) {
    const rental = row(index);
    if (!rental) continue;
    rental.items.forEach((_, itemIndex) => logs.push(create(rental, itemIndex, `preview-log-${index}-${itemIndex}`, rental.endDate || darDate(-3),
      'NORMAL', itemIndex % 2 ? 3 : 4, 'FULL_DAY', 480, 0)));
  }
  return logs;
}

function fixtureIncidents(rentals: RentalPreview[]): WorkLogIncident[] {
  const r48 = rentals.find(row => row.uid === 'preview-rental-1'),
    r47 = rentals.find(row => row.uid === 'preview-rental-2');
  const rows: WorkLogIncident[] = [];
  if (r48) rows.push({
    id: 'preview-breakdown-048',
    uid: 'preview-breakdown-048',
    rentalUid: r48.uid,
    itemUid: r48.items[0].uid,
    rootUid: 'preview-log-048-root',
    equipmentUid: r48.items[0].equipmentUid,
    equipmentCode: r48.items[0].equipmentCode,
    occurredAt: `${darDate(-2)}T11:45:00+03:00`,
    description: 'Hydraulic line failure halted planned excavation.',
    expectedCategory: 'FULL_DAY',
    expectedExtensionMinutes: 0,
    repairReady: false,
    repairStatus: 'UNDER_REPAIR',
    expectedComplete: true,
    replacementEquipmentUid: 'eq-ex022',
    replacementEquipmentCode: 'EX-022',
    replacementStartedAt: darDate(-1),
    replacementEndedAt: null,
    assignments: [{
      uid: 'preview-assignment-048',
      originalEquipmentUid: r48.items[0].equipmentUid,
      originalEquipmentCode: r48.items[0].equipmentCode,
      equipmentUid: 'eq-ex022',
      equipmentCode: 'EX-022',
      effectiveFrom: `${darDate(-1)}T07:00:00+03:00`,
      effectiveUntil: null,
      author: 'Operations lead',
      reason: 'Maintain excavation while hydraulic line is repaired.',
      endNotes: null
    }],
    repairUpdates: [{
      uid: 'preview-repair-048',
      recordedAt: `${darDate(-1)}T09:30:00+03:00`,
      author: 'Workshop team',
      status: 'UNDER_REPAIR',
      note: 'Hydraulic line replacement underway.',
      costAmount: 185000,
      costCurrency: 'TZS'
    }],
    version: 1
  });
  if (r47) rows.push({
    id: 'preview-breakdown-047',
    uid: 'preview-breakdown-047',
    rentalUid: r47.uid,
    itemUid: r47.items[0].uid,
    rootUid: 'preview-log-047-root',
    equipmentUid: r47.items[0].equipmentUid,
    equipmentCode: r47.items[0].equipmentCode,
    occurredAt: `${darDate(-1)}T08:15:00+03:00`,
    description: 'Starter fault before shift began.',
    expectedCategory: 'FULL_DAY',
    expectedExtensionMinutes: 0,
    repairReady: true,
    repairStatus: 'REPAIRED',
    expectedComplete: false,
    replacementEquipmentUid: null,
    replacementEquipmentCode: null,
    replacementStartedAt: null,
    replacementEndedAt: null,
    assignments: [],
    repairUpdates: [{
      uid: 'preview-repair-047',
      recordedAt: `${darDate()}T08:30:00+03:00`,
      author: 'Workshop team',
      status: 'REPAIRED',
      note: 'Starter replaced and machine released.',
      costAmount: 94000,
      costCurrency: 'TZS'
    }],
    version: 1
  });
  return rows;
}

/** Mock operational adapter. All records use the generic store-item cache. */
@Injectable({providedIn: 'root'})
export class WorkLogPreviewService {
  private readonly store = inject(Store<AppState>);
  private readonly source = toSignal(this.store.select(selectStoreItems(StoreItemEntity.workLog)), {initialValue: []});
  private readonly incidentSource = toSignal(this.store.select(selectStoreItems(StoreItemEntity.workLogIncident)), {initialValue: []});
  readonly rows = computed(() => (this.source() || []) as WorkLogRecord[]);
  readonly incidents = computed(() => (this.incidentSource() || []) as WorkLogIncident[]);
  readonly operators = operators;
  readonly today = darDate();
  private seeded = false;
  private readonly completed = new Map<string, string>();

  ensureSeeded(rentals: RentalPreview[]): void {
    if (this.seeded) return;
    this.seeded = true;
    if (!this.rows().length) this.store.dispatch(StoreItemActions.loadStoreItems({
      entity: StoreItemEntity.workLog,
      storeItems: fixtureLogs(rentals)
    }));
    if (!this.incidents().length) this.store.dispatch(StoreItemActions.loadStoreItems({
      entity: StoreItemEntity.workLogIncident,
      storeItems: fixtureIncidents(rentals)
    }));
  }

  expected(date: string, rentals: RentalPreview[]): WorkLogExpectedItem[] {
    if (date > this.today) return [];
    return rentals.filter(row => row.status === 'ACTIVE' && row.startDate <= date && (!row.endDate || date <= row.endDate))
      .flatMap(row => row.items.map(item => {
        const replacement = this.incidents().flatMap(incident => incident.rentalUid === row.uid && incident.itemUid === item.uid
          ? incident.assignments.map(assignment => ({incident, assignment})) : [])
          .find(({assignment}) => assignment.effectiveFrom.slice(0, 10) <= date &&
            (!assignment.effectiveUntil || date < assignment.effectiveUntil.slice(0, 10)))?.assignment;
        return {
          rentalUid: row.uid, rentalReference: row.reference, customerName: row.customerName, itemUid: item.uid,
          originalEquipmentUid: item.equipmentUid, originalEquipmentCode: item.equipmentCode,
          actualEquipmentUid: replacement?.equipmentUid || item.equipmentUid,
          actualEquipmentCode: replacement?.equipmentCode || item.equipmentCode, replacement: !!replacement
        };
      }));
  }

  eligibleIncidents(date: string, rentalUid: string, itemUid: string): WorkLogIncident[] {
    return this.incidents().filter(incident => incident.rentalUid === rentalUid && incident.itemUid === itemUid &&
      !incident.expectedComplete && incident.occurredAt.slice(0, 10) <= date);
  }

  save(draft: WorkLogDraft, rentals: RentalPreview[]): WorkLogRecord {
    const previous = this.completed.get(draft.idempotencyKey);
    if (previous) return this.rows().find(row => row.uid === previous)!;
    const rental = rentals.find(row => row.uid === draft.rentalUid),
      item = rental?.items.find(row => row.uid === draft.itemUid);
    const operator = this.operators.find(row => row.uid === draft.operatorUid);
    if (!rental || !item || !operator) throw new WorkLogPreviewError('Choose a valid rental item and operator.');
    if (rental.status !== 'ACTIVE') throw new WorkLogPreviewError('Completed rentals require an authorised correction policy.');
    if (!draft.workDate || draft.workDate < rental.startDate || draft.workDate > this.today || (rental.endDate && draft.workDate > rental.endDate))
      throw new WorkLogPreviewError('Work date must fall within the rental period.');
    if (draft.incidentTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.incidentTime))
      throw new WorkLogPreviewError('Enter a valid incident time.');
    for (const value of [draft.actualMinutes, draft.extensionMinutes, draft.expectedExtensionMinutes]) {
      if (!Number.isSafeInteger(value) || value < 0 || value % 15 !== 0) throw new WorkLogPreviewError('Hours must use nonnegative 15-minute increments.');
    }
    if (draft.mode !== 'BREAKDOWN' && draft.actualMinutes + draft.extensionMinutes === 0) throw new WorkLogPreviewError('Record some actual work or extension time.');
    if (draft.mode === 'BREAKDOWN' && (!draft.notes.trim() || !draft.expectedCategory)) throw new WorkLogPreviewError('Expected category and breakdown note are required.');
    if (draft.mode === 'RESUME' && !draft.incidentUid) throw new WorkLogPreviewError('Choose the breakdown being resumed.');
    const incident = draft.mode === 'RESUME' ? this.eligibleIncidents(draft.workDate, rental.uid, item.uid).find(row => row.uid === draft.incidentUid) : null;
    if (draft.mode === 'RESUME' && !incident) throw new WorkLogPreviewError('This breakdown is no longer eligible to resume. Review the current work history.');
    if (incident && draft.expectedRevision !== incident.version) throw new WorkLogPreviewError('The breakdown changed while you were editing. Review the latest context before saving.');
    const assigned = this.expected(draft.workDate, rentals).find(row => row.rentalUid === rental.uid && row.itemUid === item.uid);
    let performerUid = assigned?.actualEquipmentUid || item.equipmentUid,
      performerCode = assigned?.actualEquipmentCode || item.equipmentCode;
    if (draft.mode === 'NORMAL' && this.incidents().some(row => row.equipmentUid === performerUid && row.repairStatus !== 'REPAIRED'))
      throw new WorkLogPreviewError('The expected physical machine has an unresolved repair. Assign a substitute or resume the linked incident.');
    if (incident) {
      if (draft.performer === 'ORIGINAL') {
        if (this.incidents().some(row => row.equipmentUid === item.equipmentUid && row.repairStatus !== 'REPAIRED') ||
          this.incidents().some(row => row.rentalUid === rental.uid && row.itemUid === item.uid && row.assignments.some(assignment =>
            assignment.effectiveFrom.slice(0, 10) <= draft.workDate &&
            (!assignment.effectiveUntil || draft.workDate < assignment.effectiveUntil.slice(0, 10)))))
          throw new WorkLogPreviewError('The original equipment is not ready or a substitute is still active.');
        performerUid = item.equipmentUid;
        performerCode = item.equipmentCode;
      }
      if (draft.performer === 'REPLACEMENT') {
        const assignment = incident.assignments.find(row => row.effectiveFrom.slice(0, 10) <= draft.workDate &&
          (!row.effectiveUntil || draft.workDate < row.effectiveUntil.slice(0, 10)));
        if (!assignment)
          throw new WorkLogPreviewError('No valid replacement assignment covers this work date.');
        performerUid = assignment.equipmentUid;
        performerCode = assignment.equipmentCode;
      }
    }
    const uid = `preview-work-${crypto.randomUUID()}`, now = new Date().toISOString();
    const root = incident?.rootUid || null;
    const record: WorkLogRecord = {
      id: uid,
      uid,
      rentalUid: rental.uid,
      rentalReference: rental.reference,
      customerName: rental.customerName,
      itemUid: item.uid,
      originalEquipmentUid: item.equipmentUid,
      originalEquipmentCode: item.equipmentCode,
      actualEquipmentUid: performerUid,
      actualEquipmentCode: performerCode,
      operatorUid: operator.uid,
      operatorName: operator.name,
      workDate: draft.workDate,
      mode: draft.mode,
      category: draft.mode === 'RESUME' ? incident!.expectedCategory : draft.mode === 'BREAKDOWN' ? draft.expectedCategory! : draft.category,
      expectedCategory: draft.mode === 'BREAKDOWN' ? draft.expectedCategory : draft.mode === 'RESUME' ? incident!.expectedCategory : null,
      actualMinutes: draft.actualMinutes,
      extensionMinutes: draft.extensionMinutes,
      expectedExtensionMinutes: draft.mode === 'BREAKDOWN' ? draft.expectedExtensionMinutes : 0,
      incidentUid: draft.mode === 'BREAKDOWN' ? `preview-breakdown-${crypto.randomUUID()}` : incident?.uid || null,
      rootUid: root,
      expectedComplete: draft.mode === 'RESUME' ? draft.expectedComplete : draft.mode === 'NORMAL',
      notes: draft.notes.trim(),
      status: draft.mode === 'BREAKDOWN' ? 'INTERRUPTED' : draft.mode === 'RESUME' ? 'RESUMED' : 'RECORDED',
      correctedAt: null,
      correctionActor: null,
      correctionReason: null,
      createdAt: now,
      updatedAt: now,
      version: 1
    };
    if (draft.mode === 'BREAKDOWN') {
      const occurredAt = `${draft.workDate}T${draft.incidentTime || '12:00'}:00+03:00`;
      const breakdown: WorkLogIncident = {
        id: record.incidentUid!,
        uid: record.incidentUid!,
        rentalUid: rental.uid,
        itemUid: item.uid,
        rootUid: record.uid,
        equipmentUid: performerUid,
        equipmentCode: performerCode,
        occurredAt,
        description: record.notes,
        expectedCategory: draft.expectedCategory!,
        expectedExtensionMinutes: draft.expectedExtensionMinutes,
        repairReady: false,
        repairStatus: 'OPEN',
        expectedComplete: false,
        replacementEquipmentUid: null,
        replacementEquipmentCode: null,
        replacementStartedAt: null,
        replacementEndedAt: null,
        assignments: [],
        repairUpdates: [],
        version: 1
      };
      this.store.dispatch(StoreItemActions.upsertStoreItem({
        entity: StoreItemEntity.workLogIncident,
        storeItem: breakdown
      }));
    }
    this.store.dispatch(StoreItemActions.upsertStoreItem({entity: StoreItemEntity.workLog, storeItem: record}));
    if (incident) {
      const updated: WorkLogIncident = {
        ...incident,
        expectedComplete: draft.expectedComplete,
        version: incident.version + 1
      };
      this.store.dispatch(StoreItemActions.upsertStoreItem({
        entity: StoreItemEntity.workLogIncident,
        storeItem: updated
      }));
    }
    if (draft.workDate === this.today) {
      const logged = new Set(this.rows().filter(row => row.rentalUid === rental.uid && row.workDate === this.today).map(row => row.itemUid));
      const missing = Math.max(0, rental.items.filter(row => !logged.has(row.uid)).length);
      const updatedRental: RentalPreview = {
        ...rental,
        missingEquipmentLogs: missing,
        workLogState: missing === 0 ? 'COMPLETE' : logged.size ? 'PARTIAL' : 'MISSING',
        updatedAt: now,
        version: rental.version + 1
      };
      this.store.dispatch(StoreItemActions.upsertStoreItem({entity: StoreItemEntity.rental, storeItem: updatedRental}));
    }
    this.completed.set(draft.idempotencyKey, uid);
    return record;
  }

  assignReplacement(incidentUid: string, equipment: RentalEquipmentChoice, effectiveAt: string, reason: string, author: string,
                    rentals: RentalPreview[], equipmentPool: RentalEquipmentChoice[]): WorkLogAssignment {
    const incident = this.incidents().find(row => row.uid === incidentUid);
    if (!incident) throw new WorkLogPreviewError('Choose a valid breakdown.');
    const rental = rentals.find(row => row.uid === incident.rentalUid),
      item = rental?.items.find(row => row.uid === incident.itemUid);
    if (!rental || !item || rental.status !== 'ACTIVE') throw new WorkLogPreviewError('Replacement requires an active rental item.');
    if (incident.assignments.some(row => !row.effectiveUntil))
      throw new WorkLogPreviewError('End this incident’s active substitute before assigning another.');
    const previousIncident = this.incidents().find(row => row.uid !== incidentUid && row.rentalUid === incident.rentalUid &&
      row.itemUid === incident.itemUid && row.assignments.some(assignment => !assignment.effectiveUntil));
    const previousAssignment = previousIncident?.assignments.find(row => !row.effectiveUntil);
    if (previousAssignment && previousAssignment.equipmentUid !== incident.equipmentUid)
      throw new WorkLogPreviewError('Another substitute is active for this rental item. Review and end that assignment first.');
    if (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:00\+03:00$/.test(effectiveAt) ||
      Number.isNaN(Date.parse(effectiveAt)) || effectiveAt < incident.occurredAt || Date.parse(effectiveAt) > Date.now())
      throw new WorkLogPreviewError('Choose a valid effective date and time after the incident, not in the future.');
    if (equipment.retired || equipment.uid === item.equipmentUid || equipment.uid === incident.equipmentUid)
      throw new WorkLogPreviewError('Choose a different active physical machine from the original and affected equipment.');
    if (!equipmentPool.some(row => row.uid === equipment.uid)) throw new WorkLogPreviewError('Replacement equipment is unavailable.');
    if (this.incidents().some(row => row.equipmentUid === equipment.uid && row.repairStatus !== 'REPAIRED'))
      throw new WorkLogPreviewError('This physical machine has an unresolved repair.');
    const date = effectiveAt.slice(0, 10);
    if (previousAssignment) {
      if (effectiveAt <= previousAssignment.effectiveFrom) throw new WorkLogPreviewError('Handover must follow the previous assignment start.');
      if (this.rows().some(row => row.rentalUid === incident.rentalUid && row.itemUid === incident.itemUid &&
        row.actualEquipmentUid === previousAssignment.equipmentUid && row.workDate >= date && row.uid !== incident.rootUid))
        throw new WorkLogPreviewError('Recorded work on or after this handover date uses the previous substitute. Correct those entries or choose a later boundary.');
      if (incident.occurredAt >= effectiveAt) throw new WorkLogPreviewError('New substitute must start after the affected machine failed.');
    }
    if ((equipment.committedPeriods || []).some(period => !period.end || date <= period.end) ||
      this.incidents().some(row => row.assignments.some(assignment => assignment.equipmentUid === equipment.uid &&
        (!assignment.effectiveUntil || effectiveAt < assignment.effectiveUntil))))
      throw new WorkLogPreviewError('This equipment is committed during the proposed assignment.');
    const assignment: WorkLogAssignment = {
      uid: `preview-assignment-${crypto.randomUUID()}`,
      originalEquipmentUid: item.equipmentUid,
      originalEquipmentCode: item.equipmentCode,
      equipmentUid: equipment.uid,
      equipmentCode: equipment.code,
      effectiveFrom: effectiveAt,
      effectiveUntil: null,
      author,
      reason: reason.trim(),
      endNotes: null
    };
    const updated: WorkLogIncident = {
      ...incident,
      replacementEquipmentUid: equipment.uid,
      replacementEquipmentCode: equipment.code,
      replacementStartedAt: date,
      replacementEndedAt: null,
      assignments: [...incident.assignments, assignment],
      version: incident.version + 1
    };
    if (previousIncident && previousAssignment) {
      const ended: WorkLogIncident = {
        ...previousIncident, replacementEndedAt: date,
        assignments: previousIncident.assignments.map(row => row.uid === previousAssignment.uid ? {
          ...row, effectiveUntil: effectiveAt,
          endNotes: `Handover to ${equipment.code} after ${incident.uid}`
        } : row), version: previousIncident.version + 1
      };
      this.store.dispatch(StoreItemActions.upsertStoreItem({
        entity: StoreItemEntity.workLogIncident,
        storeItem: ended
      }));
    }
    this.store.dispatch(StoreItemActions.upsertStoreItem({
      entity: StoreItemEntity.workLogIncident,
      storeItem: updated
    }));
    return assignment;
  }

  endReplacement(incidentUid: string, effectiveAt: string, notes: string, rentals: RentalPreview[]): void {
    const incident = this.incidents().find(row => row.uid === incidentUid);
    const active = incident?.assignments.find(row => !row.effectiveUntil);
    if (!incident || !active) throw new WorkLogPreviewError('No active replacement assignment exists.');
    if (!notes.trim()) throw new WorkLogPreviewError('Enter a reason or handover note for ending the assignment.');
    if (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:00\+03:00$/.test(effectiveAt) ||
      effectiveAt <= active.effectiveFrom || Number.isNaN(Date.parse(effectiveAt)) || Date.parse(effectiveAt) > Date.now())
      throw new WorkLogPreviewError('End time must follow the assignment start and cannot be in the future.');
    const rental = rentals.find(row => row.uid === incident.rentalUid);
    if (rental?.status === 'ACTIVE' && this.incidents().some(row => row.equipmentUid === active.originalEquipmentUid && row.repairStatus !== 'REPAIRED'))
      throw new WorkLogPreviewError('The original machine is still under repair. Resolve its repair before returning to it, or complete the rental.');
    if (this.rows().some(row => row.rentalUid === incident.rentalUid && row.itemUid === incident.itemUid &&
      row.actualEquipmentUid === active.equipmentUid && row.workDate >= effectiveAt.slice(0, 10) &&
      row.workDate >= active.effectiveFrom.slice(0, 10)))
      throw new WorkLogPreviewError('Recorded work on or after this date uses the substitute. Choose a later boundary or correct those logs first.');
    const updated: WorkLogIncident = {
      ...incident, replacementEndedAt: effectiveAt.slice(0, 10),
      assignments: incident.assignments.map(row => row.uid === active.uid ? {
        ...row,
        effectiveUntil: effectiveAt,
        endNotes: notes.trim()
      } : row), version: incident.version + 1
    };
    this.store.dispatch(StoreItemActions.upsertStoreItem({
      entity: StoreItemEntity.workLogIncident,
      storeItem: updated
    }));
  }

  recordRepair(incidentUid: string, status: WorkLogIncident['repairStatus'], note: string, costAmount: number | null, author: string): void {
    const incident = this.incidents().find(row => row.uid === incidentUid);
    if (!incident) throw new WorkLogPreviewError('Breakdown not found.');
    if (!note.trim()) throw new WorkLogPreviewError('Enter a repair update or resolution reason.');
    if (costAmount !== null && (!Number.isFinite(costAmount) || costAmount < 0)) throw new WorkLogPreviewError('Enter a valid nonnegative operational cost.');
    const update = {
      uid: `preview-repair-${crypto.randomUUID()}`,
      recordedAt: new Date().toISOString(),
      author,
      status,
      note: note.trim(),
      costAmount,
      costCurrency: 'TZS' as const
    };
    const updated: WorkLogIncident = {
      ...incident, repairStatus: status, repairReady: status === 'REPAIRED',
      repairUpdates: [...incident.repairUpdates, update], version: incident.version + 1
    };
    this.store.dispatch(StoreItemActions.upsertStoreItem({
      entity: StoreItemEntity.workLogIncident,
      storeItem: updated
    }));
  }
}
