import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: Pick<UsersService, 'findByEmail' | 'create'>;
  let jwtService: Pick<JwtService, 'sign'>;

  beforeEach(async () => {
    // Fake implementations injected instead of the real UsersService/JwtService,
    // so the test never touches a real database or signs a real token.
    usersService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('signed.jwt.token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('respinge înregistrarea dacă emailul există deja', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        id: 1,
        email: 'ana@test.com',
      });

      await expect(
        authService.register({
          name: 'Ana',
          email: 'ana@test.com',
          password: 'parola123',
        }),
      ).rejects.toThrow(BadRequestException);

      expect(usersService.create).not.toHaveBeenCalled();
    });

    it('creează userul cu parola hash-uită și nu returnează parola', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue(null);
      (usersService.create as jest.Mock).mockImplementation(async (data) => ({
        id: 1,
        name: data.name,
        email: data.email,
        password: data.password,
      }));

      const result = await authService.register({
        name: 'Ana',
        email: 'ana@test.com',
        password: 'parola123',
      });

      // Parola trimisă către usersService.create trebuie să fie hash-uită,
      // nu parola în clar.
      const createArg = (usersService.create as jest.Mock).mock.calls[0][0];
      expect(createArg.password).not.toBe('parola123');
      expect(await bcrypt.compare('parola123', createArg.password)).toBe(
        true,
      );

      // Răspunsul către client nu trebuie să conțină parola.
      expect(result).toEqual({ id: 1, name: 'Ana', email: 'ana@test.com' });
      expect((result as any).password).toBeUndefined();
    });
  });

  describe('login', () => {
    it('respinge login-ul cu email inexistent', async () => {
      (usersService.findByEmail as jest.Mock).mockResolvedValue(null);

      await expect(
        authService.login({ email: 'nu-exist@test.com', password: 'x' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('respinge login-ul cu parolă greșită', async () => {
      const hashed = await bcrypt.hash('parola-corecta', 10);
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        id: 1,
        email: 'ana@test.com',
        password: hashed,
      });

      await expect(
        authService.login({ email: 'ana@test.com', password: 'gresita' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('returnează un access_token la login valid', async () => {
      const hashed = await bcrypt.hash('parola-corecta', 10);
      (usersService.findByEmail as jest.Mock).mockResolvedValue({
        id: 1,
        email: 'ana@test.com',
        password: hashed,
      });

      const result = await authService.login({
        email: 'ana@test.com',
        password: 'parola-corecta',
      });

      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 1,
        email: 'ana@test.com',
      });
      expect(result).toEqual({ access_token: 'signed.jwt.token' });
    });
  });
});