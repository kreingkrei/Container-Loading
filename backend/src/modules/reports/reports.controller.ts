import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ReportsService } from './reports.service';
import { CreateSnapshotDto } from './dto/create-snapshot.dto';
import { CompareSnapshotsDto } from './dto/compare-snapshots.dto';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  // ── Static routes first (avoid :planId conflicts) ──────────────────────────

  @Get('dashboard')
  getDashboard() {
    return this.reportsService.getDashboard();
  }

  @Post('compare-snapshots')
  @HttpCode(HttpStatus.OK)
  compareSnapshots(@Body() dto: CompareSnapshotsDto) {
    return this.reportsService.compareSnapshots(dto);
  }

  @Delete('snapshots/:snapId')
  deleteSnapshot(
    @Param('snapId') snapId: string,
    @CurrentUser() user: any,
  ) {
    return this.reportsService.deleteSnapshot(snapId, user.id, user.role);
  }

  @Delete('shares/:shareId')
  revokeShare(
    @Param('shareId') shareId: string,
    @CurrentUser() user: any,
  ) {
    return this.reportsService.revokeShareLink(shareId, user.id, user.role);
  }

  // ── Public shared report (no auth) ─────────────────────────────────────────

  @Public()
  @Get('shared/:token')
  getSharedReport(@Param('token') token: string) {
    return this.reportsService.getByShareToken(token);
  }

  @Public()
  @Get('shared/:token/pdf')
  async downloadSharedPdf(@Param('token') token: string, @Res() res: Response) {
    try {
      const { doc, filename } = await this.reportsService.generateSharedPdf(token);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.pipe(res);
      doc.end();
    } catch (err: any) {
      res.status(err.status || 500).json({ message: err.message || 'Failed to generate PDF' });
    }
  }

  // ── Plan-scoped routes ─────────────────────────────────────────────────────

  @Get(':planId')
  getReport(@Param('planId') planId: string) {
    return this.reportsService.getReport(planId);
  }

  @Post(':planId/pdf')
  @HttpCode(HttpStatus.OK)
  async downloadPdf(
    @Param('planId') planId: string,
    @Res() res: Response,
  ) {
    try {
      const { doc, filename } = await this.reportsService.generatePdf(planId);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.pipe(res);
      doc.end();
    } catch (err: any) {
      res.status(err.status || 500).json({ message: err.message || 'Failed to generate PDF' });
    }
  }

  @Post(':planId/excel')
  @HttpCode(HttpStatus.OK)
  async downloadExcel(
    @Param('planId') planId: string,
    @Res() res: Response,
  ) {
    try {
      const { buffer, filename } = await this.reportsService.generateExcel(planId);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (err: any) {
      res.status(err.status || 500).json({ message: err.message || 'Failed to generate Excel' });
    }
  }

  @Post(':planId/snapshot')
  saveSnapshot(
    @Param('planId') planId: string,
    @Body() dto: CreateSnapshotDto,
    @CurrentUser() user: any,
  ) {
    return this.reportsService.saveSnapshot(planId, dto, user.id);
  }

  @Get(':planId/snapshots')
  listSnapshots(@Param('planId') planId: string) {
    return this.reportsService.listSnapshots(planId);
  }

  @Post(':planId/share')
  createShare(
    @Param('planId') planId: string,
    @CurrentUser() user: any,
  ) {
    return this.reportsService.createShareLink(planId, user.id);
  }

  @Get(':planId/shares')
  listShares(@Param('planId') planId: string) {
    return this.reportsService.listShareLinks(planId);
  }
}
