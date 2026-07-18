import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { BoardsModule } from './boards/boards.module';
import { CardsModule } from './cards/cards.module';
import { WebsocketModule } from './websocket/websocket.module';

@Module({
  imports: [UsersModule, PrismaModule, AuthModule, BoardsModule, CardsModule, WebsocketModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
