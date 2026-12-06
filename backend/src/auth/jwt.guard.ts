import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { PrismaService } from '../prisma.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private p: PrismaService) {}

  async canActivate(ctx: ExecutionContext) {
    const r = ctx.switchToHttp().getRequest<Request>();
    const publicGet = [
      '/api/health',
      '/api/countries',
      '/api/public/cases',
      '/api/public/impact',
      '/api/public/organizations',
      '/api/documents/cases',
      '/api/auth/bootstrap-admin/availability',
    ];
    const publicPost = [
      '/api/auth/login',
      '/api/auth/admin/login',
      '/api/auth/register',
      '/api/auth/bootstrap-admin',
      '/api/auth/refresh',
      '/api/auth/logout',
      '/api/auth/verify-email',
    ];
    const publicProfilePhoto = r.method === 'GET' &&
      /^\/api\/users\/[a-z0-9]+\/profile-photo$/i.test(r.path);

    if (
      (r.method === 'GET' && (
        publicProfilePhoto || publicGet.includes(r.path) ||
        r.path.startsWith('/api/public/countries/') ||
        r.path.startsWith('/api/documents/cases/') ||
        r.path.startsWith('/api/country-operations/public/')
      )) ||
      (r.method === 'POST' && publicPost.includes(r.path))
    ) return true;

    const h = r.headers.authorization;
    if (!h?.startsWith('Bearer ')) throw new UnauthorizedException('Authentication required.');
    try {
      const payload: any = await this.jwt.verifyAsync(h.slice(7), {
        secret: process.env.JWT_ACCESS_SECRET,
      });
      const u = await this.p.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          name: true,
          countryCode: true,
          supportGroup: true,
          role: true,
          status: true,
          mfaEnabled: true,
          emailVerifiedAt: true,
          publicIdentityMode: true,
          publicAlias: true,
        },
      });
      if (!u || u.status !== 'ACTIVE' || !u.emailVerifiedAt) {
        throw new UnauthorizedException('Account unavailable.');
      }
      (r as any).user = { ...payload, user: u };
      return true;
    } catch (e) {
      if (e instanceof UnauthorizedException) throw e;
      throw new UnauthorizedException('Invalid or expired access token.');
    }
  }
}
