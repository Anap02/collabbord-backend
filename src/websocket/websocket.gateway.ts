import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: 'http://localhost:5173',
    credentials: true,
  },
})
export class WebsocketGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token;

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_SECRET,
      });

      console.log(`Client autentificat: ${payload.email}`);
    } catch (error) {
      console.log(error);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    console.log(`Client deconectat: ${client.id}`);
  }

  
  @SubscribeMessage('joinBoard')
  handleJoinBoard(
    @ConnectedSocket() client: Socket,
    @MessageBody() boardId: number,
  ) {
    client.join(`board-${boardId}`);
  }

  
  notifyCardCreated(boardId: number, card: unknown) {
    this.server.to(`board-${boardId}`).emit('cardCreated', card);
  }

  notifyCardUpdated(boardId: number, card: unknown) {
    this.server.to(`board-${boardId}`).emit('cardUpdated', card);
  }

  notifyCardDeleted(boardId: number, cardId: number) {
    this.server.to(`board-${boardId}`).emit('cardDeleted', { id: cardId });
  }

  notifyImportProgress(boardId: number,progress: number,) {  
    this.server.to(`board-${boardId}`).emit('importProgress', {progress, });
  }

  
  
}