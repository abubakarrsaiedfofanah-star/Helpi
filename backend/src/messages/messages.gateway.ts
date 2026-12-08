import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma.service';

@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: process.env.CORS_ORIGINS?.split(',').map((value) => value.trim()) || [] },
})
export class MessagesGateway {
  @WebSocketServer() server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  broadcastMessage(threadId: string, message: unknown) {
    this.server?.to(`thread:${threadId}`).emit('message:new', message);
  }

  async handleConnection(socket: Socket) {
    try {
      const token = (
        socket.handshake.auth?.token ||
        socket.handshake.headers.authorization?.replace('Bearer ', '')
      ) as string | undefined;
      if (!token || !process.env.JWT_ACCESS_SECRET) {
        socket.disconnect(true);
        return;
      }

      const payload: any = await this.jwt.verifyAsync(token, {
        secret: process.env.JWT_ACCESS_SECRET,
      });
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, status: true },
      });
      if (!user || user.status !== 'ACTIVE') {
        socket.disconnect(true);
        return;
      }

      socket.data.userId = user.id;
    } catch {
      socket.disconnect(true);
    }
  }

  @SubscribeMessage('thread:join')
  async join(
    @ConnectedSocket() socket: Socket,
    @MessageBody() body: { threadId?: string },
  ) {
    const userId = socket.data?.userId as string | undefined;
    const threadId = body?.threadId;
    if (!userId) return { ok: false, error: 'Authentication required.' };
    if (!threadId || threadId.length > 100) {
      return { ok: false, error: 'Invalid conversation.' };
    }

    const thread = await this.prisma.messageThread.findFirst({
      where: { id: threadId, participants: { some: { id: userId } } },
      select: { id: true },
    });
    if (!thread) return { ok: false, error: 'Not a participant.' };

    await socket.join(`thread:${threadId}`);
    return { ok: true };
  }

  @SubscribeMessage('message:send')
  async send(
    @ConnectedSocket() socket: Socket,
    @MessageBody() body: { threadId?: string; body?: string },
  ) {
    const userId = socket.data?.userId as string | undefined;
    const threadId = body?.threadId;
    const text = (body?.body || '').trim();
    if (!userId) return { ok: false, error: 'Authentication required.' };
    if (!threadId || threadId.length > 100 || !text || text.length > 4000) {
      return { ok: false, error: 'Invalid message.' };
    }

    const thread = await this.prisma.messageThread.findFirst({
      where: { id: threadId, participants: { some: { id: userId } } },
      select: { id: true },
    });
    if (!thread) return { ok: false, error: 'Not a participant.' };

    const message = await this.prisma.message.create({
      data: { threadId, senderId: userId, body: text },
    });
    await this.prisma.messageThread.update({
      where: { id: threadId },
      data: { updatedAt: new Date() },
    });
    this.server?.to(`thread:${threadId}`).emit('message:new', message);
    return { ok: true, message };
  }

  private async callThread(socket: Socket, threadId: string) {
    const userId = socket.data?.userId as string | undefined;
    if (!userId || !threadId || threadId.length > 100) return null;
    return this.prisma.messageThread.findFirst({
      where: { id: threadId, participants: { some: { id: userId } } },
      select: { id: true },
    });
  }

  @SubscribeMessage('call:invite')
  async invite(
    @ConnectedSocket() socket: Socket,
    @MessageBody() body: { threadId?: string; type?: 'audio' | 'video' },
  ) {
    const thread = await this.callThread(socket, body?.threadId || '');
    if (!thread || !['audio', 'video'].includes(body?.type || '')) {
      return { ok: false, error: 'Call unavailable.' };
    }
    await socket.join(`thread:${thread.id}`);
    socket.to(`thread:${thread.id}`).emit('call:incoming', {
      threadId: thread.id,
      from: socket.data.userId,
      type: body.type,
    });
    return { ok: true };
  }

  @SubscribeMessage('call:accept')
  async accept(
    @ConnectedSocket() socket: Socket,
    @MessageBody() body: { threadId?: string },
  ) {
    const thread = await this.callThread(socket, body?.threadId || '');
    if (!thread) return { ok: false, error: 'Call unavailable.' };
    await socket.join(`thread:${thread.id}`);
    socket.to(`thread:${thread.id}`).emit('call:accepted', { threadId: thread.id });
    return { ok: true };
  }

  @SubscribeMessage('call:reject')
  async reject(
    @ConnectedSocket() socket: Socket,
    @MessageBody() body: { threadId?: string },
  ) {
    const thread = await this.callThread(socket, body?.threadId || '');
    if (!thread) return { ok: false, error: 'Call unavailable.' };
    socket.to(`thread:${thread.id}`).emit('call:rejected', { threadId: thread.id });
    return { ok: true };
  }

  @SubscribeMessage('call:signal')
  async signal(
    @ConnectedSocket() socket: Socket,
    @MessageBody() body: { threadId?: string; signal?: Record<string, unknown> },
  ) {
    const thread = await this.callThread(socket, body?.threadId || '');
    if (
      !thread ||
      !body?.signal ||
      !['offer', 'answer', 'ice'].includes(String(body.signal.type))
    ) {
      return { ok: false, error: 'Call signal unavailable.' };
    }
    socket.to(`thread:${thread.id}`).emit('call:signal', {
      threadId: thread.id,
      from: socket.data.userId,
      signal: body.signal,
    });
    return { ok: true };
  }

  @SubscribeMessage('call:end')
  async end(
    @ConnectedSocket() socket: Socket,
    @MessageBody() body: { threadId?: string },
  ) {
    const thread = await this.callThread(socket, body?.threadId || '');
    if (!thread) return { ok: false, error: 'Call unavailable.' };
    socket.to(`thread:${thread.id}`).emit('call:ended', { threadId: thread.id });
    return { ok: true };
  }
}
