import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

const ALLOWED_ROLES = ['ADMIN', 'CASHIER', 'WAREHOUSE'];

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, pass: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { username },
    });
    if (!user) {
      return null;
    }
    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (!isMatch) {
      return null;
    }
    const { passwordHash, ...result } = user;
    return result;
  }

  async login(loginDto: { username: string; password: string }) {
    const user = await this.validateUser(
      (loginDto.username || '').trim(),
      loginDto.password || '',
    );
    if (!user) {
      throw new UnauthorizedException('نام کاربری یا رمز عبور اشتباه است');
    }
    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      tenantId: user.tenantId,
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        tenantId: user.tenantId,
      },
    };
  }

  async register(registerDto: { username: string; password: string; role?: string }) {
    const username = (registerDto.username || '').trim();
    const password = registerDto.password || '';

    if (username.length < 3 || username.length > 40) {
      throw new BadRequestException('نام کاربری باید بین ۳ تا ۴۰ کاراکتر باشد');
    }
    if (/\s/.test(username)) {
      throw new BadRequestException('نام کاربری نباید فاصله داشته باشد');
    }
    if (password.length < 6) {
      throw new BadRequestException('رمز عبور باید حداقل ۶ کاراکتر باشد');
    }

    const role = String(registerDto.role || 'CASHIER').toUpperCase();
    if (!ALLOWED_ROLES.includes(role)) {
      throw new BadRequestException('نقش کاربری انتخاب‌شده معتبر نیست');
    }

    const existing = await this.prisma.user.findUnique({
      where: { username },
    });
    if (existing) {
      throw new ConflictException('این نام کاربری قبلاً ثبت شده است');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    try {
      // Every new account gets its own isolated tenant (store) that starts
      // completely empty: no brands, customers or invoices from other accounts.
      const user = await this.prisma.$transaction(async (tx) => {
        const tenant = await tx.tenant.create({
          data: { name: `فروشگاه ${username}` },
        });

        // A default warehouse is structural (not inventory), so purchasing and
        // stock transfers work from day one. It contains no products.
        await tx.warehouse.create({
          data: {
            tenantId: tenant.id,
            name: 'انبار اصلی',
            code: 'MAIN',
            isDefault: true,
            isActive: true,
          },
        });

        return tx.user.create({
          data: {
            username,
            passwordHash,
            role,
            tenantId: tenant.id,
          },
          select: {
            id: true,
            username: true,
            role: true,
            tenantId: true,
            createdAt: true,
          },
        });
      });

      const payload = {
        sub: user.id,
        username: user.username,
        role: user.role,
        tenantId: user.tenantId,
      };

      return {
        access_token: this.jwtService.sign(payload),
        user,
      };
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException('این نام کاربری قبلاً ثبت شده است');
      }
      throw err;
    }
  }
}
