import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './strategies/jwt.strategy';
import { SignOptions } from 'jsonwebtoken';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    UsersModule,
    PassportModule,
  JwtModule.register({
  secret: process.env.JWT_SECRET!,
  signOptions: {
    expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as SignOptions['expiresIn'],
  },
})
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
  ],
   exports: [JwtModule], 
})
export class AuthModule {}