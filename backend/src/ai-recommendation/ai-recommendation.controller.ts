import { Body, Controller, Get, Post, Request, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AIRecommendationService } from './ai-recommendation.service';
import { GenerateGuideDto } from './dto/generate-guide.dto';

@ApiTags('AI Recommendations')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('ai-recommendations')
export class AIRecommendationController {
  constructor(private service: AIRecommendationService) {}

  @Get()
  getRecommendations(@Request() req: any) {
    return this.service.getRecommendations(req.user.id);
  }

  @Post('guide')
  generateGuide(@Request() req: any, @Body() dto: GenerateGuideDto) {
    return this.service.generateGuide(req.user.id, dto);
  }

  @Get('guide')
  getGuide(@Request() req: any) {
    return this.service.getGuide(req.user.id);
  }
}
