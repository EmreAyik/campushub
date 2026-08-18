import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../entities/user.entity';
import { Club } from '../entities/club.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ClubLoginDto } from './dto/club-login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Club) private clubRepo: Repository<Club>,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.userRepo.findOne({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      email: dto.email,
      passwordHash,
      fullName: dto.fullName,
      role: UserRole.STUDENT,
      interests: dto.interests ?? [],
      interestsDetail: dto.interestsDetail ?? undefined,
    });
    await this.userRepo.save(user);

    return this.buildToken(user);
  }

  async login(dto: LoginDto) {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: dto.email })
      .getOne();
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    return this.buildToken(user);
  }

  async clubLogin(dto: ClubLoginDto) {
    const club = await this.clubRepo
      .createQueryBuilder('club')
      .addSelect('club.adminPasswordHash')
      .where('club.adminEmail = :email', { email: dto.adminEmail })
      .getOne();
    if (!club) throw new UnauthorizedException('Invalid club credentials');

    const valid = await bcrypt.compare(dto.password, club.adminPasswordHash);
    if (!valid) throw new UnauthorizedException('Invalid club credentials');

    return {
      access_token: this.jwtService.sign({
        sub: club.id,
        email: club.adminEmail,
        role: UserRole.CLUB_ADMIN,
        clubId: club.id,
      }),
      club: { id: club.id, name: club.name },
    };
  }

  private buildToken(user: User) {
    return {
      access_token: this.jwtService.sign({
        sub: user.id,
        email: user.email,
        role: user.role,
      }),
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        onboardingCompleted: user.onboardingCompleted ?? false,
      },
    };
  }
}
