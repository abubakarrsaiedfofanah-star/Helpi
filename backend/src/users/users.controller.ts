import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { PrismaService } from '../prisma.service';
import { AuthService } from '../auth/auth.service';
import { UpdateProfileDto } from './update-profile.dto';
import { decodeProfilePhoto } from './profile-photo';
import { CountryOperationsService } from '../country-operations.service';

@Controller('users')
export class UsersController {
  constructor(private readonly prisma: PrismaService, private readonly auth: AuthService, private readonly countryOps: CountryOperationsService) {}

  @Get('profile')
  async profile(@Req() request: Request) {
    const userId = (request as any).user.sub as string;
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, name: true, countryCode: true, role: true,
        status: true, emailVerifiedAt: true, mfaEnabled: true,
        publicIdentityMode: true, publicAlias: true, createdAt: true,
        lastLoginAt: true, profilePhoto: { select: { userId: true, updatedAt: true } },
      },
    });
    if (!user) throw new NotFoundException('Profile not found.');
    const { profilePhoto, ...profile } = user;
    return { ...profile, hasProfilePhoto: Boolean(profilePhoto), profilePhotoUpdatedAt: profilePhoto?.updatedAt ?? null };
  }

  @Patch('profile')
  async updateProfile(@Req() request: Request, @Body() dto: UpdateProfileDto) {
    const userId = (request as any).user.sub as string;
    const current = await this.prisma.user.findUnique({
      where: { id: userId }, select: { publicIdentityMode: true },
    });
    if (!current) throw new NotFoundException('Profile not found.');
    const country = dto.countryCode ? await this.countryOps.get(dto.countryCode) : null;
    if (country?.enabled === false) throw new BadRequestException('Requests are unavailable in that country.');

    const anonymous = dto.anonymousPublic ?? current.publicIdentityMode === 'ANONYMOUS';
    const photo = decodeProfilePhoto(dto.profilePhotoBase64, dto.profilePhotoMimeType);
    if (anonymous && photo) throw new BadRequestException('Anonymous profiles cannot publish a profile photo.');
    if (photo && dto.removeProfilePhoto) throw new BadRequestException('Choose a photo or remove the existing photo.');

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(country ? { countryCode: country.countryCode } : {}),
          ...(dto.anonymousPublic !== undefined
            ? { publicIdentityMode: anonymous ? 'ANONYMOUS' : (dto.publicAlias?.trim() ? 'ALIAS' : 'REAL_NAME') }
            : dto.publicAlias !== undefined
              ? { publicIdentityMode: dto.publicAlias.trim() ? 'ALIAS' : 'REAL_NAME' }
              : {}),
          ...(dto.publicAlias !== undefined ? { publicAlias: dto.publicAlias.trim() || null } : {}),
        },
      });
      if (anonymous || dto.removeProfilePhoto) {
        await tx.userProfilePhoto.deleteMany({ where: { userId } });
      } else if (photo) {
        await tx.userProfilePhoto.upsert({
          where: { userId },
          create: { userId, ...photo },
          update: { ...photo },
        });
      }
    });
    return this.profile(request);
  }

  @Get(':id/profile-photo')
  async profilePhoto(@Param('id') id: string, @Res() response: Response) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        publicIdentityMode: true,
        profilePhoto: { select: { imageData: true, mimeType: true, updatedAt: true } },
      },
    });
    if (!user || user.publicIdentityMode === 'ANONYMOUS' || !user.profilePhoto) {
      throw new NotFoundException('Profile photo not found.');
    }
    response.set({
      'Content-Type': user.profilePhoto.mimeType,
      'Content-Length': String(user.profilePhoto.imageData.length),
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
      ETag: `W/"${user.profilePhoto.updatedAt.getTime()}-${user.profilePhoto.imageData.length}"`,
      'X-Content-Type-Options': 'nosniff',
    });
    response.send(user.profilePhoto.imageData);
  }

  @Get('sessions')
  sessions(@Req() request: Request) {
    return this.prisma.refreshSession.findMany({
      where: { userId: (request as any).user.sub, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, createdAt: true, expiresAt: true, deviceName: true, ipAddress: true, userAgent: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('logout-all')
  logoutAll(@Req() request: Request) {
    return this.auth.revokeAll((request as any).user.sub);
  }
}
