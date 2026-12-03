import {effective, invoice, lineCharge, monthModel, offHireLabel, reportModel} from './worksheet-calc';
import {Worksheet, emptyDraft, markKey} from './worksheet.model';

function sheet(): Worksheet {
  return {
    rentalUid: 'r1', reference: 'RNT-1', title: 'CRJE · Quarry', status: 'ACTIVE', customerUid: 'c1', customerName: 'CRJE',
    customerTin: '123-456-789', siteName: 'Quarry', startDate: '2026-09-01', plannedEndDate: null, endedOn: null, revision: 3,
    vatPercent: 18, currency: 'TZS', dateFrom: '2026-09-01', dateTo: '2026-09-30', sites: ['Quarry'],
    lines: [
      {itemUid: 'ex', equipmentUid: 'ino', code: 'INO', name: 'Excavator 320E', dailyRate: 30000, currency: 'TZS', extraHourRate: null, units: [
        {equipmentUid: 'ino', code: 'INO', name: 'Excavator 320E', startDate: '2026-09-01', endDate: '2026-09-05', own: true, active: false, returnedOn: null},
        {equipmentUid: 'kubwa', code: 'KUBWA', name: 'Excavator 320D', startDate: '2026-09-05', endDate: null, own: false, active: true, returnedOn: null},
      ]},
      {itemUid: 'gr', equipmentUid: 'grd', code: 'GRD-01', name: 'Grader', dailyRate: 80000, currency: 'TZS', extraHourRate: 12000, units: [
        {equipmentUid: 'grd', code: 'GRD-01', name: 'Grader', startDate: '2026-09-01', endDate: null, own: true, active: true, returnedOn: null},
      ]},
    ],
    marks: [
      {itemUid: 'ex', equipmentUid: 'ino', workDate: '2026-09-01', mark: 'FULL', hours: null},
      {itemUid: 'ex', equipmentUid: 'ino', workDate: '2026-09-02', mark: 'HALF', hours: null},
      {itemUid: 'ex', equipmentUid: 'ino', workDate: '2026-09-05', mark: 'BREAKDOWN', hours: null},
      {itemUid: 'ex', equipmentUid: 'kubwa', workDate: '2026-09-05', mark: 'FULL', hours: null},
      {itemUid: 'gr', equipmentUid: 'grd', workDate: '2026-09-01', mark: 'HOURLY', hours: 4},
      {itemUid: 'gr', equipmentUid: 'grd', workDate: '2026-09-02', mark: 'FULL', hours: null},
    ],
    extraHours: [
      {itemUid: 'ex', workDate: '2026-09-01', hours: 2, dayPrice: null},
      {itemUid: 'gr', workDate: '2026-09-02', hours: 3, dayPrice: 20000},
    ],
    remarks: [{itemUid: 'ex', workDate: '2026-09-05', text: 'INO broke down, KUBWA sent'}],
    siteMoves: [],
    offHires: [{uid: 'o1', itemUid: 'gr', startDate: '2026-09-03', endDate: '2026-09-05'}],
    trips: [{uid: 't1', tripDate: '2026-09-05', equipmentUid: 'kubwa', equipmentCode: 'KUBWA', equipmentName: 'Excavator 320D',
      tripCount: 2, pricePerTrip: 150000, total: 300000, origin: 'Yard', destination: 'Quarry'}],
  };
}

describe('worksheet calculations', () => {
  it('bills full, half and replacement days with flat extra hours at rate ÷ 8', () => {
    const data = sheet();
    const charge = lineCharge(data, effective(data, emptyDraft()), data.lines[0], '2026-09-01', '2026-09-30');
    expect(charge.days).toBe(2.5);
    expect(charge.flatExtraHours).toBe(2);
    expect(charge.amount).toBe(2.5 * 30000 + 2 * 30000 / 8);
  });

  it('bills hourly days at rate ÷ 8, specific day charges once, and skips off hire', () => {
    const data = sheet();
    const charge = lineCharge(data, effective(data, emptyDraft()), data.lines[1], '2026-09-01', '2026-09-30');
    expect(charge.hourlyHours).toBe(4);
    expect(charge.specific).toEqual([{date: '2026-09-02', hours: 3, amount: 20000}]);
    expect(charge.offDays).toBe(3);
    expect(charge.amount).toBe(80000 + 4 * 10000 + 20000);
  });

  it('applies unsaved draft edits over the saved marks', () => {
    const data = sheet();
    const draft = emptyDraft();
    draft.marks[markKey('ex', 'ino', '2026-09-02')] = {mark: null, hours: null};
    draft.rates['ex'] = 40000;
    const charge = lineCharge(data, effective(data, draft), data.lines[0], '2026-09-01', '2026-09-30');
    expect(charge.days).toBe(2);
    expect(charge.daysAmount).toBe(80000);
  });

  it('builds the month grid, totals and VAT', () => {
    const data = sheet();
    const model = monthModel(data, effective(data, emptyDraft()), 2026, 8);
    expect(model.rows.length).toBe(30);
    expect(model.columns.map(column => column.kind)).toEqual(['unit', 'unit', 'ext', 'unit', 'ext', 'trip', 'tripRemark']);
    const firstRow = model.rows[0].cells;
    expect(firstRow[1].kind).toBe('before');
    expect(model.rows[3].cells[3].kind).toBe('off');
    expect(model.transport.amount).toBe(300000);
    const lines = 2.5 * 30000 + 2 * 3750 + 80000 + 40000 + 20000;
    expect(model.subtotal).toBe(lines + 300000);
    expect(model.vat).toBeCloseTo((lines + 300000) * 0.18);
    expect(model.feet[0].secondary).toBe('1 breakdown day');
  });

  it('marks replacements and events on the report, and prices the invoice', () => {
    const data = sheet();
    const eff = effective(data, emptyDraft());
    const report = reportModel(data, eff, 2026, 8, false);
    expect(report.rows[4].cells[0]).toEqual(jasmine.objectContaining({mark: '✓', rep: 'R1'}));
    expect(report.rows[4].remarks[0]).not.toContain('TZS');
    expect(report.eventDays.flatMap(day => day.events.map(event => event.type))).toContain('Replacement');
    const bill = invoice(data, eff, '2026-09-01', '2026-09-30');
    expect(bill.lines.at(-1)).toEqual({name: 'Lowbed · transport', quantity: '2 trips', amount: 300000});
    expect(bill.subtotal).toBe(report.subtotal);
  });

  it('starts the calendar on the rental start date and keeps going past a planned end', () => {
    const data = {...sheet(), startDate: '2026-09-10', plannedEndDate: '2026-09-15'};
    const model = monthModel(data, effective(data, emptyDraft()), 2026, 8);
    expect(model.rows[0].date).toBe('2026-09-10');
    expect(model.rows.length).toBe(21);
    expect(model.rows.at(-1)!.cells[0].kind).not.toBe('ended');
  });

  it('labels off-hire spans', () => {
    expect(offHireLabel({startDate: '2026-09-03', endDate: '2026-09-05'})).toBe('Off hire 3–5 Sep');
    expect(offHireLabel({startDate: '2026-09-03', endDate: null})).toBe('Off hire from 3 Sep');
  });
});
