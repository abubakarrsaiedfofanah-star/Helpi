import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CaseStatus, Prisma, UserRole, UserStatus } from '@prisma/client';

import { PrismaService } from '../prisma.service';
import { StorageService } from '../storage/storage.service';
import { MessagesGateway } from '../messages/messages.gateway';

const userAdminFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  supportGroup: true,
  countryCode: true,
  createdAt: true,
  lastLoginAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly messagesGateway: MessagesGateway,
  ) {}

  async dashboard() {
    const [users, activeUsers, pendingUsers, suspendedUsers, publishedRequests,
      openReports, safeguarding, organizations, requestGroups] = await Promise.all([
      this.prisma.user.count({ where: { role: { not: UserRole.ADMIN } } }),
      this.prisma.user.count({ where: { role: { not: UserRole.ADMIN }, status: 'ACTIVE' } }),
      this.prisma.user.count({ where: { role: { not: UserRole.ADMIN }, status: 'PENDING' } }),
      this.prisma.user.count({ where: { role: { not: UserRole.ADMIN }, status: 'SUSPENDED' } }),
      this.prisma.helpCase.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.report.count({ where: { status: { in: ['OPEN', 'IN_REVIEW'] } } }),
      this.prisma.safeguardingCase.count({
        where: { status: { in: ['OPEN', 'TRIAGED', 'INVESTIGATING'] } },
      }),
      this.prisma.organization.count(),
      this.prisma.helpCase.groupBy({
        by: ['category'],
        where: { status: 'PUBLISHED' },
        _count: { _all: true },
      }),
    ]);
    return {
      users,
      activeUsers,
      pendingUsers,
      suspendedUsers,
      publishedRequests,
      openReports,
      safeguarding,
      organizations,
      requestGroups,
    };
  }

  async users(search = '', status?: UserStatus, page = 1, pageSize = 25) {
    const safePage = Math.max(1, Math.floor(Number.isFinite(page) ? page : 1));
    const safePageSize = Math.min(
      100,
      Math.max(1, Math.floor(Number.isFinite(pageSize) ? pageSize : 25)),
    );
    const term = search.trim();
    const where: Prisma.UserWhereInput = {
      role: { not: UserRole.ADMIN },
      ...(status ? { status } : {}),
      ...(term
        ? {
            OR: [
              { name: { contains: term, mode: 'insensitive' } },
              { email: { contains: term, mode: 'insensitive' } },
              { countryCode: { contains: term, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: userAdminFields,
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safePageSize,
        take: safePageSize,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page: safePage, pageSize: safePageSize };
  }

  async messageMembers(search = '') {
    const term = search.trim();
    if (term.length < 2) return [];
    return this.prisma.user.findMany({
      where: {
        role: { not: UserRole.ADMIN },
        status: UserStatus.ACTIVE,
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { email: { contains: term, mode: 'insensitive' } },
          { countryCode: { contains: term, mode: 'insensitive' } },
        ],
      },
      select: { id: true, name: true, email: true, role: true, supportGroup: true, countryCode: true },
      orderBy: { name: 'asc' },
      take: 25,
    });
  }

  async messageThreads(search = '') {
    const term = search.trim();
    const where: Prisma.MessageThreadWhereInput = {
      messages: { some: {} },
      ...(term ? {
        participants: { some: { role: { not: UserRole.ADMIN }, OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { email: { contains: term, mode: 'insensitive' } },
        ] } },
      } : {}),
    };
    const threads = await this.prisma.messageThread.findMany({
      where,
      select: {
        id: true,
        status: true,
        case: { select: { id: true, category: true, title: true } },
        participants: { where: { role: { not: UserRole.ADMIN } }, select: {
          id: true, name: true, email: true, role: true, supportGroup: true,
        } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
    return threads.map(({ messages, _count, ...thread }) => ({
      ...thread,
      lastMessageAt: messages[0]?.createdAt ?? null,
      messageCount: _count.messages,
    }));
  }

  async reviewThread(
    adminId: string,
    threadId: string,
    reason: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const reviewReason = reason.trim();
    if (reviewReason.length < 12 || reviewReason.length > 300) {
      throw new BadRequestException('Enter a safety reason of 12 to 300 characters.');
    }
    const thread = await this.prisma.messageThread.findUnique({
      where: { id: threadId },
      select: {
        id: true,
        status: true,
        participants: { select: { id: true, name: true, email: true, role: true } },
        messages: {
          orderBy: { createdAt: 'asc' }, take: 200,
          select: {
            id: true, senderId: true, body: true, createdAt: true,
            attachmentKey: true, attachmentName: true, attachmentMimeType: true,
            sender: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });
    if (!thread) throw new NotFoundException('Conversation not found.');
    if (!thread.participants.some((participant) => participant.role !== UserRole.ADMIN)) {
      throw new NotFoundException('Conversation not found.');
    }

    await this.prisma.auditLog.create({ data: {
      userId: adminId,
      action: 'ADMIN_CHAT_REVIEWED',
      ipAddress,
      userAgent,
      metadata: { threadId, reason: reviewReason, messageCount: thread.messages.length },
    } });

    const messages = await Promise.all(thread.messages.map(async (message) => ({
      ...message,
      sender: { ...message.sender, name: message.sender.role === UserRole.ADMIN ? 'Helpi Safety Team' : message.sender.name },
      attachmentUrl: message.attachmentKey
        ? (await this.storage.createDownloadUrl(message.attachmentKey)).downloadUrl
        : null,
    })));
    return { id: thread.id, status: thread.status, participants: thread.participants, messages };
  }

  async sendMemberMessage(
    adminId: string,
    recipientId: string,
    body: string,
    kind: 'MESSAGE' | 'WARNING',
    reason: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const text = body.trim();
    const auditReason = reason.trim();
    if (!text || text.length > 4000) throw new BadRequestException('Enter a message of 1 to 4,000 characters.');
    if (auditReason.length < 12 || auditReason.length > 300) {
      throw new BadRequestException('Enter a reason of 12 to 300 characters.');
    }
    const recipient = await this.prisma.user.findFirst({
      where: { id: recipientId, role: { not: UserRole.ADMIN }, status: UserStatus.ACTIVE },
      select: { id: true },
    });
    if (!recipient) throw new NotFoundException('Active community member not found.');

    const participantFilter: Prisma.MessageThreadWhereInput = {
      caseId: null,
      status: 'OPEN',
      AND: [
        { participants: { some: { id: adminId } } },
        { participants: { some: { id: recipientId } } },
        { participants: { every: { id: { in: [adminId, recipientId] } } } },
      ],
    };
    let thread = await this.prisma.messageThread.findFirst({ where: participantFilter, select: { id: true } });
    if (!thread) {
      thread = await this.prisma.messageThread.create({
        data: { participants: { connect: [{ id: adminId }, { id: recipientId }] } },
        select: { id: true },
      });
    }

    const messageBody = `${kind === 'WARNING' ? 'Safety notice from Helpi: ' : 'Message from Helpi Support: '}${text}`;
    const now = new Date();
    const [, message] = await this.prisma.$transaction([
      this.prisma.messageThread.update({ where: { id: thread.id }, data: { updatedAt: now } }),
      this.prisma.message.create({ data: { threadId: thread.id, senderId: adminId, body: messageBody } }),
      this.prisma.notification.create({ data: {
        userId: recipientId,
        type: 'MESSAGE',
        title: kind === 'WARNING' ? 'Safety notice from Helpi' : 'Message from Helpi Support',
        body: text.slice(0, 180),
      } }),
      this.prisma.auditLog.create({ data: {
        userId: adminId,
        action: kind === 'WARNING' ? 'ADMIN_WARNING_SENT' : 'ADMIN_MEMBER_MESSAGE_SENT',
        ipAddress,
        userAgent,
        metadata: { targetUserId: recipientId, threadId: thread.id, reason: auditReason },
      } }),
    ]);
    this.messagesGateway.broadcastMessage(thread.id, message);
    return { threadId: thread.id, message };
  }

  async setUserStatus(
    adminId: string,
    targetId: string,
    status: UserStatus,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const allowedStatuses: UserStatus[] = [
      UserStatus.ACTIVE,
      UserStatus.SUSPENDED,
      UserStatus.DISABLED,
    ];
    if (!allowedStatuses.includes(status)) {
      throw new BadRequestException('Choose an allowed account status.');
    }
    if (adminId === targetId && status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('You cannot disable your own administrator account.');
    }
    const target = await this.prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, role: true, status: true },
    });
    if (!target) throw new NotFoundException('Account not found.');
    if (target.status === UserStatus.PENDING && status === UserStatus.ACTIVE) {
      throw new ForbiddenException('Pending accounts must complete email verification first.');
    }
    if (target.role === UserRole.ADMIN && status !== UserStatus.ACTIVE) {
      const activeAdmins = await this.prisma.user.count({
        where: { role: UserRole.ADMIN, status: UserStatus.ACTIVE },
      });
      if (target.status === UserStatus.ACTIVE && activeAdmins <= 1) {
        throw new ConflictException('At least one active administrator must remain.');
      }
    }

    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.user.update({
        where: { id: targetId },
        data: { status },
        select: userAdminFields,
      });
      if (status !== UserStatus.ACTIVE) {
        await transaction.refreshSession.updateMany({
          where: { userId: targetId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      await transaction.auditLog.create({
        data: {
          userId: adminId,
          action: 'ADMIN_USER_STATUS_CHANGED',
          ipAddress,
          userAgent,
          metadata: { targetUserId: targetId, previousStatus: target.status, status },
        },
      });
      return updated;
    });
  }

  async requests() {
    const requests = await this.prisma.helpCase.findMany({
      where: { status: { in: [CaseStatus.PUBLISHED, CaseStatus.PAUSED] } },
      select: {
        id: true,
        category: true,
        goalMinor: true,
        currency: true,
        countryCode: true,
        city: true,
        publicDisplayName: true,
        publicIdentityMode: true,
        status: true,
        createdAt: true,
        owner: {
          select: { name: true, publicAlias: true, publicIdentityMode: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return requests.map(({ owner, ...request }) => ({
      ...request,
      requesterName:
        request.publicIdentityMode === 'ANONYMOUS'
          ? 'Anonymous member'
          : request.publicDisplayName ||
            (owner.publicIdentityMode === 'ANONYMOUS'
              ? 'Anonymous member'
              : owner.publicIdentityMode === 'ALIAS'
                ? owner.publicAlias || 'Community member'
                : owner.name),
    }));
  }

  async updateRequestStatus(
    adminId: string,
    requestId: string,
    status: 'PUBLISHED' | 'PAUSED',
    ipAddress?: string,
    userAgent?: string,
  ) {
    if (![CaseStatus.PUBLISHED, CaseStatus.PAUSED].includes(status)) {
      throw new BadRequestException('Choose an allowed request status.');
    }
    const current = await this.prisma.helpCase.findUnique({
      where: { id: requestId },
      select: { id: true, status: true },
    });
    if (!current || (current.status !== CaseStatus.PUBLISHED && current.status !== CaseStatus.PAUSED)) {
      throw new NotFoundException('Published request not found.');
    }
    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.helpCase.update({
        where: { id: requestId },
        data: { status },
        select: { id: true, category: true, goalMinor: true, currency: true, status: true },
      });
      await transaction.auditLog.create({
        data: {
          userId: adminId,
          action: 'ADMIN_REQUEST_VISIBILITY_CHANGED',
          ipAddress,
          userAgent,
          metadata: { requestId, previousStatus: current.status, status },
        },
      });
      return updated;
    });
  }

  organizations() {
    return this.prisma.organization.findMany({
      select: {
        id: true,
        name: true,
        type: true,
        countryCode: true,
        city: true,
        description: true,
        website: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  safetyReports() {
    return this.prisma.report.findMany({
      where: { status: { in: ['OPEN', 'IN_REVIEW'] } },
      select: {
        id: true,
        type: true,
        description: true,
        status: true,
        createdAt: true,
        reporter: { select: { id: true, name: true } },
        case: { select: { id: true, category: true, countryCode: true } },
      },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
  }

  async updateReportStatus(
    adminId: string,
    reportId: string,
    status: 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED',
    ipAddress?: string,
    userAgent?: string,
  ) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      select: { id: true, status: true },
    });
    if (!report) throw new NotFoundException('Report not found.');
    const [updated] = await this.prisma.$transaction([
      this.prisma.report.update({ where: { id: reportId }, data: { status } }),
      this.prisma.auditLog.create({
        data: {
          userId: adminId,
          action: 'ADMIN_REPORT_STATUS_CHANGED',
          ipAddress,
          userAgent,
          metadata: { reportId, previousStatus: report.status, status },
        },
      }),
    ]);
    return updated;
  }

  audit() {
    return this.prisma.auditLog.findMany({
      select: {
        id: true,
        action: true,
        ipAddress: true,
        metadata: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
