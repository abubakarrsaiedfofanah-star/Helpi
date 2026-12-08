import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import { CountryOperationsService } from '../country-operations.service';
import { PrismaService } from '../prisma.service';
import { CreateCaseDto } from './dto';
import { CaseCategory } from './dto';

const publicCaseFields = {
  id: true,
  title: true,
  description: true,
  category: true,
  goalMinor: true,
  currency: true,
  countryCode: true,
  city: true,
  status: true,
  publicIdentityMode: true,
  publicDisplayName: true,
  createdAt: true,
};

@Injectable()
export class CasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly countryOps: CountryOperationsService,
  ) {}

  async list(q?: string, category?: string, country?: string, excludeOwnerId?: string) {
    const query = q?.trim();
    const matchingCategory = query
      ? Object.values(CaseCategory).find(
          (value) => value.toLowerCase() === query.toLowerCase().replace(/\s+/g, '_'),
        )
      : undefined;
    const requests = await this.prisma.helpCase.findMany({
      where: {
        status: 'PUBLISHED',
        ...(excludeOwnerId ? { ownerId: { not: excludeOwnerId } } : {}),
        ...(category ? { category: category as any } : {}),
        ...(country ? { countryCode: country.toUpperCase() } : {}),
        ...(query
          ? {
              OR: [
                { city: { contains: query, mode: 'insensitive' } },
                ...(matchingCategory ? [{ category: matchingCategory as any }] : []),
              ],
            }
          : {}),
      },
      select: {
        ...publicCaseFields,
        owner: {
          select: {
            id: true,
            publicIdentityMode: true,
            publicAlias: true,
            name: true,
            profilePhoto: { select: { updatedAt: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return requests.map((request) => this.withPublicIdentity(request));
  }

  mine(userId: string) {
    return this.prisma.helpCase.findMany({
      where: { ownerId: userId },
      select: publicCaseFields,
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, dto: CreateCaseDto) {
    const country = await this.countryOps.get(dto.countryCode);
    if (country.enabled === false) {
      throw new ForbiddenException('Requests are unavailable in this country.');
    }
    if (!country.currencies.includes(dto.currency.toUpperCase())) {
      throw new ForbiddenException('This currency is not available in this country.');
    }

    return this.prisma.helpCase.create({
      data: {
        title: dto.title?.trim() || 'Financial support request',
        description: dto.description?.trim() || 'Contact directly to discuss support.',
        category: dto.category,
        goalMinor: dto.goalMinor,
        currency: dto.currency.toUpperCase(),
        countryCode: dto.countryCode.toUpperCase(),
        city: dto.city,
        ownerId: userId,
        status: 'PUBLISHED',
        publicIdentityMode: dto.publicIdentityMode || 'REAL_NAME',
        publicDisplayName: dto.publicDisplayName?.trim() || null,
      },
      select: publicCaseFields,
    });
  }

  async get(id: string) {
    const request = await this.prisma.helpCase.findUnique({
      where: { id },
      select: {
        ...publicCaseFields,
        owner: {
          select: {
            id: true,
            publicIdentityMode: true,
            publicAlias: true,
            name: true,
            profilePhoto: { select: { updatedAt: true } },
          },
        },
      },
    });
    if (!request || request.status !== 'PUBLISHED') {
      throw new NotFoundException('Request not found.');
    }
    return this.withPublicIdentity(request);
  }

  private withPublicIdentity<T extends {
    publicIdentityMode: string | null;
    owner: { id: string; publicIdentityMode: string; publicAlias: string | null; name: string; profilePhoto: { updatedAt: Date } | null };
  }>(request: T) {
    const { owner, ...publicRequest } = request;
    const identityMode = request.publicIdentityMode ?? owner.publicIdentityMode;
    const publicOwner = identityMode === 'ANONYMOUS'
      ? { publicIdentityMode: 'ANONYMOUS' }
      : identityMode === 'ALIAS'
        ? { publicIdentityMode: 'ALIAS', publicAlias: owner.publicAlias, ...(owner.profilePhoto ? { profilePhotoUserId: owner.id, profilePhotoUpdatedAt: owner.profilePhoto.updatedAt } : {}) }
        : { publicIdentityMode: 'REAL_NAME', name: owner.name, ...(owner.profilePhoto ? { profilePhotoUserId: owner.id, profilePhotoUpdatedAt: owner.profilePhoto.updatedAt } : {}) };
    return { ...publicRequest, owner: publicOwner };
  }

  async updateStatus(userId: string, id: string, status: 'PAUSED' | 'DRAFT') {
    const request = await this.prisma.helpCase.findUnique({ where: { id } });
    if (!request) throw new NotFoundException('Request not found.');
    if (request.ownerId !== userId) throw new ForbiddenException();
    return this.prisma.helpCase.update({
      where: { id },
      data: { status },
      select: publicCaseFields,
    });
  }
}
