import { Controller, Get, Post, Delete, Param, Query, UseGuards, Request, UseInterceptors, UploadedFile } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { PhotosService } from './photos.service';
import { PhotoContext } from '../entities/photo.entity';

@ApiTags('Photos')
@Controller('photos')
export class PhotosController {
  constructor(private service: PhotosService) {}

  @Get('club/:clubId')
  findByClub(@Param('clubId') clubId: string, @Query('context') context?: PhotoContext) {
    return this.service.findByClub(clubId, context);
  }

  @Get('event/:eventId')
  findByEvent(@Param('eventId') eventId: string) {
    return this.service.findByEvent(eventId);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Post('upload')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(file.originalname)}`;
        cb(null, uniqueName);
      },
    }),
  }))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Request() req: any,
    @Query('clubId') clubId: string,
    @Query('context') context: PhotoContext,
    @Query('eventId') eventId?: string,
  ) {
    return this.service.create({
      clubId,
      uploadedBy: req.user.id,
      url: `/uploads/${file.filename}`,
      context,
      eventId: eventId || null,
    });
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.service.delete(id);
  }
}
