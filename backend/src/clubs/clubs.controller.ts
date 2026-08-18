import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { ClubsService } from './clubs.service';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';

const imageStorage = diskStorage({
  destination: './uploads/clubs',
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${extname(file.originalname).toLowerCase()}`);
  },
});

const imageFilter = (_req: any, file: any, cb: any) => {
  if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.mimetype)) {
    return cb(new BadRequestException('Sadece resim yuklenebilir'), false);
  }
  cb(null, true);
};

@ApiTags('Clubs')
@Controller('clubs')
export class ClubsController {
  constructor(private service: ClubsService) {}

  @Get()
  findAll(@Query('category') category?: string, @Query('search') search?: string) {
    return this.service.findAll(category, search);
  }

  @Get('categories')
  getCategories() {
    return this.service.getCategories();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findById(id);
  }

  @Get(':id/stats')
  getStats(@Param('id') id: string) {
    return this.service.getStats(id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN')
  @Post()
  create(@Body() dto: CreateClubDto) {
    return this.service.create(dto);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN', 'CLUB_ADMIN')
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateClubDto) {
    return this.service.update(id, body);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('SUPER_ADMIN', 'CLUB_ADMIN')
  @Post(':id/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: imageStorage,
      fileFilter: imageFilter,
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  upload(
    @Param('id') id: string,
    @UploadedFile() file: any,
    @Body('target') target: 'logo' | 'cover' | 'gallery' = 'gallery',
  ) {
    if (!file) throw new BadRequestException('Dosya alinamadi');
    const url = `/uploads/clubs/${file.filename}`;
    return this.service.applyUpload(id, target, url);
  }
}
