import { EmailService } from './email.service';

describe('EmailService', () => {
  let service: EmailService;

  beforeEach(() => {
    service = new EmailService();
    process.env.SENDGRID_API_KEY = 'test-key';
    process.env.SENDGRID_FROM_EMAIL = 'noreply@collabboard.dev';
  });

  it('trimite un request corect catre SendGrid', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true }) as any;

    await service.send('anapirvu687@gmail.com', 'Subiect', 'Continut');

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.sendgrid.com/v3/mail/send',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer test-key' }),
      }),
    );

    const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body.personalizations[0].to[0].email).toBe('anapirvu687@gmail.com');
    expect(body.subject).toBe('Subiect');
  });

  it('arunca eroare daca SendGrid raspunde cu status non-ok', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: () => Promise.resolve('Unauthorized'),
    }) as any;

    await expect(service.send('anapirvu687@gmail.com', 'S', 'C')).rejects.toThrow(/401/);
  });

  it('arunca eroare daca lipsesc variabilele de mediu', async () => {
    delete process.env.SENDGRID_API_KEY;

    await expect(service.send('anapirvu687@gmail.com', 'S', 'C')).rejects.toThrow(/SENDGRID_API_KEY/);
  });
});