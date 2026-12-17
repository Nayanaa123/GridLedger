const { validateAndSaveReading } = require('../utils/readingService');
const Meter = require('../models/Meter');
const Reading = require('../models/Reading');

jest.mock('../models/Meter', () => ({ findOne: jest.fn() }));
jest.mock('../models/Reading', () => ({ findOne: jest.fn(), create: jest.fn() }));

const validMeter = {
  _id: 'm1',
  meterId: 'M001',
  status: 'active',
  consumer: { _id: 'c1', consumerId: 'C001' },
};

const mockMeter = (meter) =>
  Meter.findOne.mockReturnValue({ populate: jest.fn().mockResolvedValue(meter) });

const input = {
  meterId: 'M001',
  consumerId: 'C001',
  readingDate: '2020-01-15',
  previousReading: 100,
  currentReading: 150,
};

beforeEach(() => {
  jest.resetAllMocks();
  mockMeter(validMeter);
  Reading.findOne.mockResolvedValue(null);
});

describe('validateAndSaveReading', () => {
  test('valid reading is saved with correct units', async () => {
    Reading.create.mockResolvedValue({ units: 50 });
    const result = await validateAndSaveReading(input);
    expect(result.ok).toBe(true);
    expect(Reading.create).toHaveBeenCalledWith(
      expect.objectContaining({ units: 50, period: '2020-01', meterId: 'M001' })
    );
  });

  test('current reading lower than previous is rejected', async () => {
    const result = await validateAndSaveReading({ ...input, currentReading: 50 });
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('currentReading (50) is lower than previousReading (100)');
    expect(Reading.create).not.toHaveBeenCalled();
  });

  test('duplicate meter + month is rejected', async () => {
    Reading.findOne.mockResolvedValue({ _id: 'r1' });
    const result = await validateAndSaveReading(input);
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('Duplicate: meter M001 already has a reading for 2020-01');
  });

  test('unknown meter is rejected', async () => {
    mockMeter(null);
    const result = await validateAndSaveReading({ ...input, meterId: 'm999' });
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('Meter M999 does not exist');
  });

  test('meter belonging to another consumer is rejected', async () => {
    mockMeter({ ...validMeter, consumer: { _id: 'c2', consumerId: 'C002' } });
    const result = await validateAndSaveReading(input);
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('Meter M001 is not assigned to consumer C001');
  });

  test('missing currentReading is rejected', async () => {
    const { currentReading, ...noCurrent } = input;
    const result = await validateAndSaveReading(noCurrent);
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('currentReading is missing');
  });
});