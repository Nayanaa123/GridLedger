const { calculateCharges } = require('../utils/charges');
const Bill = require('../models/Bill');

describe('calculateCharges', () => {
  const tariff = { ratePerUnit: 5, fixedCharge: 50, taxPercent: 5 };

  test('rate 5, fixed 50, tax 5%, 150 units -> amount 840', () => {
    const r = calculateCharges(150, tariff);
    expect(r.energyCharge).toBeCloseTo(750);
    expect(r.fixedCharge).toBeCloseTo(50);
    expect(r.taxAmount).toBeCloseTo(40);
    expect(r.amount).toBeCloseTo(840);
  });

  test('zero units -> only fixed charge plus tax (52.50)', () => {
    const r = calculateCharges(0, tariff);
    expect(r.energyCharge).toBeCloseTo(0);
    expect(r.fixedCharge).toBeCloseTo(50);
    expect(r.taxAmount).toBeCloseTo(2.5);
    expect(r.amount).toBeCloseTo(52.5);
  });
});

describe('Bill late fee virtuals', () => {
  const pastDate = new Date('2020-01-01');
  const futureDate = new Date('2099-01-01');

  test('pending, overdue bill: amount 630, lateFeePercent 2 -> lateFeeDue 12.60, payable 642.60', () => {
    const bill = new Bill({
      amount: 630,
      lateFeePercent: 2,
      status: 'pending',
      dueDate: pastDate,
    });
    expect(bill.lateFeeDue).toBeCloseTo(12.6);
    expect(bill.payable).toBeCloseTo(642.6);
  });

  test('pending bill with future dueDate -> lateFeeDue 0', () => {
    const bill = new Bill({
      amount: 630,
      lateFeePercent: 2,
      status: 'pending',
      dueDate: futureDate,
    });
    expect(bill.lateFeeDue).toBeCloseTo(0);
    expect(bill.payable).toBeCloseTo(630);
  });

  test('paid bill -> lateFeeDue returns stored lateFee', () => {
    const bill = new Bill({
      amount: 630,
      lateFeePercent: 2,
      status: 'paid',
      dueDate: pastDate,
      lateFee: 12.6,
    });
    expect(bill.lateFeeDue).toBeCloseTo(12.6);
    expect(bill.payable).toBeCloseTo(642.6);
  });
});