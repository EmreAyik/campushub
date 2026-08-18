import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../entities/comment.entity';
import { User, UserRole } from '../entities/user.entity';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment) private repo: Repository<Comment>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  async deleteOwn(id: string, userId: string, role?: string) {
    const comment = await this.repo.findOne({ where: { id } });
    if (!comment) throw new NotFoundException('Comment not found');
    const isAdmin = role === UserRole.CLUB_ADMIN || role === UserRole.SUPER_ADMIN;
    if (!isAdmin && comment.userId !== userId) {
      throw new ForbiddenException('Sadece kendi yorumunuzu silebilirsiniz');
    }
    await this.repo.remove(comment);
    return { success: true };
  }

  async findByAnnouncement(announcementId: string) {
    return this.repo.find({
      where: { announcementId, isHidden: false },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });
  }

  async create(userId: string, announcementId: string, body: string) {
    const comment = this.repo.create({ userId, announcementId, body });
    const saved = await this.repo.save(comment);
    await this.userRepo.increment({ id: userId }, 'points', 5);
    return saved;
  }

  async hide(id: string) {
    await this.repo.update(id, { isHidden: true });
    return { success: true };
  }

}
