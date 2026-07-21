import { ImportService } from './import.service';

describe('ImportService', () => {
  let service: ImportService;

  beforeEach(() => {
    service = new ImportService();
  });

  it('acceptă un rând valid fără assignee (câmp opțional gol)', async () => {
    const csv = [
      'title,description,assigneeEmail',
      'Card fara assignee,O descriere,',
    ].join('\n');

    const report = await service.validateCsv(Buffer.from(csv));

    expect(report.totalRows).toBe(1);
    expect(report.validCount).toBe(1);
    expect(report.invalidCount).toBe(0);
  });

  it('respinge un rând fără title', async () => {
    const csv = [
      'title,description,assigneeEmail',
      ',Fara titlu,ana@test.com',
    ].join('\n');

    const report = await service.validateCsv(Buffer.from(csv));

    expect(report.validCount).toBe(0);
    expect(report.invalidCount).toBe(1);
    expect(report.invalidRows[0].row).toBe(1);
  });

  it('respinge un rând cu assigneeEmail invalid', async () => {
    const csv = [
      'title,description,assigneeEmail',
      'Card ok,O descriere,nu-e-un-email',
    ].join('\n');

    const report = await service.validateCsv(Buffer.from(csv));

    expect(report.invalidCount).toBe(1);
    expect(report.invalidRows[0].errors[0]).toMatch(/email/i);
  });

  it('validează fiecare rând independent (un rând greșit nu oprește restul)', async () => {
    const csv = [
      'title,description,assigneeEmail',
      'Card valid 1,desc,ana@test.com',
      ',Fara titlu,',
      'Card valid 2,desc,',
    ].join('\n');

    const report = await service.validateCsv(Buffer.from(csv));

    expect(report.totalRows).toBe(3);
    expect(report.validCount).toBe(2);
    expect(report.invalidCount).toBe(1);
    expect(report.invalidRows[0].row).toBe(2);
  });
});