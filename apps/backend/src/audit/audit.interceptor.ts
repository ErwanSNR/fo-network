import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Observable, concatMap } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuditDelegate, AuditTarget, resolveAuditTarget, sanitizeBody, toJson } from './audit-helpers';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Audit');

  constructor(private readonly prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    if (context.getType() !== 'http') return next.handle();

    const req = context.switchToHttp().getRequest();
    const target = resolveAuditTarget(req.method, req.path);
    const userId: number | undefined = req.user?.userId;
    if (!target || !userId) return next.handle();

    // Ambil kondisi data SEBELUM diubah/dihapus
    let oldValue: unknown;
    if ((target.action === 'UPDATE' || target.action === 'DELETE') && target.entityId !== null) {
      oldValue = await this.snapshot(target.delegate, target.entityId).catch(() => undefined);
    }

    return next.handle().pipe(
      concatMap(async (result) => {
        await this.write(target, userId, req.body, oldValue, result);
        return result;
      }),
    );
  }

  private async snapshot(delegate: AuditDelegate, id: number): Promise<unknown> {
    const client = this.prisma as unknown as Record<
      string,
      { findUnique: (args: unknown) => Promise<unknown> }
    >;
    if (delegate === 'appUser') {
      // Jangan pernah menyimpan password hash
      return client.appUser.findUnique({
        where: { id },
        select: { id: true, name: true, email: true, role: true },
      });
    }
    return client[delegate].findUnique({ where: { id } });
  }

  // Kegagalan mencatat audit tidak boleh menggagalkan request utama
  private async write(
    target: AuditTarget,
    userId: number,
    body: unknown,
    oldValue: unknown,
    result: unknown,
  ) {
    try {
      // Handler bisa mengembalikan data mentah atau yang sudah dibungkus {data: ...}
      const payload = (result as { data?: unknown } | null)?.data ?? result;

      // Import dalam mode dryRun tidak mengubah data, jadi tidak dicatat
      if (target.action === 'IMPORT' && (payload as { dryRun?: boolean })?.dryRun) return;

      let entityId = target.entityId ?? 0;
      if (target.action === 'CREATE') {
        const createdId = (payload as { id?: unknown } | null)?.id;
        if (typeof createdId === 'number') entityId = createdId;
      }

      let newValue: unknown;
      if (target.action === 'IMPORT') newValue = toJson(payload);
      else if (target.action !== 'DELETE') newValue = toJson(sanitizeBody(body));

      await this.prisma.auditLog.create({
        data: {
          userId,
          entityType: target.entityType,
          entityId,
          action: target.action,
          oldValue: toJson(oldValue) as Prisma.InputJsonValue | undefined,
          newValue: newValue as Prisma.InputJsonValue | undefined,
        },
      });
    } catch (e) {
      this.logger.warn(`Gagal mencatat audit log: ${(e as Error).message}`);
    }
  }
}