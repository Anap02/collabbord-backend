import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(private usersService: UsersService, private jwtService: JwtService,) {}

  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersService.findByEmail(
      registerDto.email,
    );

    if (existingUser) {
      throw new BadRequestException(
        'Email already exists',
      );
    }

    const hashedPassword = await bcrypt.hash(
      registerDto.password,
      10,
    );

    const user = await this.usersService.create({
      ...registerDto,
      password: hashedPassword,
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
    };
  }

  async login(loginDto: LoginDto) {

    const user = await this.usersService.findByEmail(loginDto.email);

    if (!user) {
        throw new BadRequestException("Email sau parola sunt gresite");
    }

    const passwordOk = await bcrypt.compare(
        loginDto.password,
        user.password,
    );

    if (!passwordOk) {
        throw new BadRequestException("Email sau parola sunt gresite");
    }

    const payload = {
        sub: user.id,
        email: user.email,
    };

    return {
        access_token: this.jwtService.sign(payload),
    };

}
}