import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Photo, PhotoContext } from '../entities/photo.entity';

@Injectable()
export class PhotosService {
  constructor(@InjectRepository(Photo) private repo: Repository<Photo>) {}

  async findByClub(clubId: string, context?: PhotoContext) {
    const where: any = { clubId };
    if (context) where.context = context;
    return this.repo.find({ where, order: { uploadedAt: 'DESC' } });
  }

  async findByEvent(eventId: string) {
    return this.repo.find({ where: { eventId, context: PhotoContext.GALLERY }, order: { uploadedAt: 'DESC' } });
  }

  async create(data: Partial<Photo>) {
    const photo = this.repo.create(data);
    return this.repo.save(photo);
  }

  async delete(id: string) {
    const photo = await this.repo.findOne({ where: { id } });
    if (!photo) throw new NotFoundException('Photo not found');
    await this.repo.remove(photo);
    return { success: true };
  }
}
