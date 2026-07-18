import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { WebsocketGateway } from './websocket.gateway';
import { AuthModule } from "../auth/auth.module";
@Module({
  imports: [AuthModule],
  providers: [WebsocketGateway]
})
export class WebsocketModule {}
