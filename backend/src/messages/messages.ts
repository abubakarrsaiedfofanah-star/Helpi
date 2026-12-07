import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  InternalServerErrorException,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Request } from 'express';
import { PrismaService } from '../prisma.service';
import { StorageService } from '../storage/storage.service';
import { MessagesGateway } from './messages.gateway';

const zeroDecimalCurrencies = new Set(['BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF']);
const threeDecimalCurrencies = new Set(['BHD','IQD','JOD','KWD','LYD','OMR','TND']);
function currencyDigits(code: string) { const c=code.toUpperCase(); return zeroDecimalCurrencies.has(c)?0:threeDecimalCurrencies.has(c)?3:2; }

export class SendMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  body!: string;
}

export class ChatUploadDto {
  @IsString() @MaxLength(120) mimeType!: string;
  @IsInt() @Min(1) @Max(104857600) sizeBytes!: number;
}

export class ChatAttachmentDto {
  @IsString() @MinLength(1) @MaxLength(300) key!: string;
  @IsString() @MinLength(1) @MaxLength(180) name!: string;
  @IsString() @MaxLength(120) mimeType!: string;
  @IsOptional() @IsString() @MaxLength(1000) caption?: string;
}

export class StartCaseChatDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  caseId!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2_000_000_000)
  offerAmountMinor?: number;
}

@Controller('messages')
export class MessagesController {
  constructor(private p: PrismaService, private storage: StorageService, private gateway: MessagesGateway) {}

  private async participant(threadId: string, userId: string) {
    const thread = await this.p.messageThread.findFirst({
      where: { id: threadId, participants: { some: { id: userId } } },
    });
    if (!thread) throw new ForbiddenException();
    return thread;
  }

  @Post('threads/:id/attachments/upload-url')
  async chatUploadUrl(@Req() r: Request, @Param('id') id: string, @Body() d: ChatUploadDto) {
    const uid = (r as any).user.sub;
    await this.participant(id, uid);
    if (!d.mimeType.startsWith('image/') && !d.mimeType.startsWith('video/')) {
      throw new BadRequestException('Choose an image or video.');
    }
    try {
      return await this.storage.createUploadUrl({ ownerId: uid, mimeType: d.mimeType, sizeBytes: d.sizeBytes, folder: 'chat-media' });
    } catch (e) {
      const reason = e instanceof Error ? e.message : '';
      if (reason.includes('not configured')) throw new InternalServerErrorException('Chat media storage is not configured on the API.');
      throw new BadRequestException(reason || 'This file cannot be uploaded.');
    }
  }

  @Post('threads/:id/attachments')
  async sendAttachment(@Req() r: Request, @Param('id') id: string, @Body() d: ChatAttachmentDto) {
    const uid = (r as any).user.sub;
    await this.participant(id, uid);
    if (!d.key.startsWith(`chat-media/${uid}/`) || (!d.mimeType.startsWith('image/') && !d.mimeType.startsWith('video/'))) {
      throw new BadRequestException('Invalid chat attachment.');
    }
    const message = await this.p.message.create({ data: {
      threadId: id, senderId: uid, body: d.caption?.trim() || '',
      attachmentKey: d.key, attachmentName: d.name, attachmentMimeType: d.mimeType,
    } });
    await this.p.messageThread.update({ where: { id }, data: { updatedAt: new Date() } });
    const result = { ...message, attachmentUrl: (await this.storage.createDownloadUrl(d.key)).downloadUrl };
    this.gateway.broadcastMessage(id, result);
    return result;
  }

  @Get('threads')
  async threads(@Req() r: Request) {
    const uid = (r as any).user.sub;
    const threads = await this.p.messageThread.findMany({
      where: { participants: { some: { id: uid } } },
      include: {
        case: {
          select: {
            id: true,
            title: true,
            category: true,
            goalMinor: true,
            currency: true,
            countryCode: true,
            city: true,
            ownerId: true,
            publicIdentityMode: true,
            publicDisplayName: true,
            owner: { select: { name: true, publicAlias: true, publicIdentityMode: true } },
          },
        },
        participants: {
          select: { id: true, name: true, publicAlias: true, publicIdentityMode: true, role: true },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { body: true, attachmentName: true, attachmentMimeType: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return threads.map(({ case: request, participants, messages, ...thread }) => {
      const requestMode = request?.publicIdentityMode ?? request?.owner.publicIdentityMode;
      const requesterName = requestMode === 'ANONYMOUS'
        ? 'Anonymous member'
        : requestMode === 'ALIAS'
          ? request?.owner.publicAlias ?? 'Helpi member'
          : request?.publicDisplayName ?? request?.owner.name ?? 'Helpi member';
      return {
        ...thread,
        case: request ? {
          id: request.id,
          title: request.title,
          category: request.category,
          goalMinor: request.goalMinor,
          currency: request.currency,
          countryCode: request.countryCode,
          city: request.city,
        } : null,
        participants: participants.map(({ id, name, publicAlias, publicIdentityMode, role }) => ({
          id,
          name: role === 'ADMIN'
            ? 'Helpi Safety Team'
            : request && id === request.ownerId
            ? requesterName
            : publicIdentityMode === 'ANONYMOUS'
              ? 'Anonymous member'
              : publicIdentityMode === 'ALIAS'
                ? publicAlias ?? 'Helpi member'
                : name,
        })),
        messages,
      };
    });
  }

  @Post('threads')
  async startCaseChat(@Req() r: Request, @Body() d: StartCaseChatDto) {
    const userId = (r as any).user.sub;
    const request = await this.p.helpCase.findUnique({
      where: { id: d.caseId },
      select: {
        id: true,
        ownerId: true,
        title: true,
        currency: true,
        status: true,
      },
    });
    if (!request || request.status !== 'PUBLISHED') {
      throw new ForbiddenException('This request is not available.');
    }
    if (request.ownerId === userId) {
      throw new BadRequestException('You cannot offer help on your own request.');
    }

    const existingThreads = await this.p.messageThread.findMany({
      where: {
        caseId: request.id,
        participants: { some: { id: request.ownerId } },
      },
      include: { participants: { select: { id: true } } },
    });
    let thread = existingThreads.find((candidate) =>
      candidate.participants.some((participant) => participant.id === userId),
    );

    if (!thread) {
      thread = await this.p.messageThread.create({
        data: {
          caseId: request.id,
          participants: {
            connect: [{ id: userId }, { id: request.ownerId }],
          },
        },
        include: { participants: { select: { id: true } } },
      });
    }

    const message = d.offerAmountMinor
      ? `I would like to offer ${request.currency} ${(d.offerAmountMinor / (10 ** currencyDigits(request.currency))).toFixed(currencyDigits(request.currency))}. Let's connect to discuss details.`
      : `Hello, I saw your support request and would like to talk about how I can help.`;
    const existingMessageCount = await this.p.message.count({ where: { threadId: thread.id } });
    let initialMessage;
    if (d.offerAmountMinor || existingMessageCount === 0) {
      initialMessage = await this.p.message.create({
        data: { threadId: thread.id, senderId: userId, body: message },
      });
    }
    await this.p.messageThread.update({
      where: { id: thread.id },
      data: { updatedAt: new Date() },
    });

    if (initialMessage) this.gateway.broadcastMessage(thread.id, initialMessage);

    return { id: thread.id, title: request.title };
  }

  @Get('threads/:id')
  async messages(@Req() r: Request, @Param('id') id: string) {
    const uid = (r as any).user.sub;
    const thread = await this.p.messageThread.findFirst({
      where: { id, participants: { some: { id: uid } } },
    });
    if (!thread) throw new ForbiddenException();
    const messages = await this.p.message.findMany({
      where: { threadId: id },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return Promise.all(messages.reverse().map(async (message) => ({
      ...message,
      attachmentUrl: message.attachmentKey ? (await this.storage.createDownloadUrl(message.attachmentKey)).downloadUrl : null,
    })));
  }

  @Post('threads/:id')
  async send(
    @Req() r: Request,
    @Param('id') id: string,
    @Body() d: SendMessageDto,
  ) {
    const uid = (r as any).user.sub;
    const thread = await this.p.messageThread.findFirst({
      where: { id, participants: { some: { id: uid } } },
    });
    if (!thread) throw new ForbiddenException();
    const message = await this.p.message.create({
      data: { threadId: id, senderId: uid, body: d.body },
    });
    await this.p.messageThread.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
    this.gateway.broadcastMessage(id, message);
    return message;
  }
}
