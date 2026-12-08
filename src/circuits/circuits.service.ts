import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCircuitDto } from './dto/create-circuit.dto';
import { UpdateCircuitDto } from './dto/update-circuit.dto';

const CIRCUIT_INCLUDE = {
  siteA: { select: { id: true, name: true, type: true } },
  siteB: { select: { id: true, name: true, type: true } },
  client: { select: { id: true, name: true } },
} as const;

@Injectable()
export class CircuitsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseInt(name: string, value?: string) {
    if (value === undefined || value === '') return undefined;
    const n = Number(value);
    if (!Number.isInteger(n)) throw new BadRequestException(`${name} harus berupa angka bulat`);
    return n;
  }

  private assertDifferentSites(siteAId: number, siteBId: number) {
    if (siteAId === siteBId) {
      throw new BadRequestException('Site ujung A dan ujung B tidak boleh sama');
    }
  }

  private async ensureSite(id: number, label: string) {
    const site = await this.prisma.site.findUnique({ where: { id } });
    if (!site) throw new NotFoundException(`Site ${label} (ID ${id}) tidak ditemukan`);
  }

  private async ensureClient(id: number) {
    const client = await this.prisma.client.findUnique({ where: { id } });
    if (!client) throw new NotFoundException(`Client ID ${id} tidak ditemukan`);
  }

  findAll(siteId?: string, clientId?: string, search?: string) {
    const siteIdNum = this.parseInt('siteId', siteId);
    const clientIdNum = this.parseInt('clientId', clientId);
    return this.prisma.circuit.findMany({
      where: {
        ...(siteIdNum !== undefined
          ? { OR: [{ siteAId: siteIdNum }, { siteBId: siteIdNum }] }
          : {}),
        ...(clientIdNum !== undefined ? { clientId: clientIdNum } : {}),
        ...(search ? { name: { contains: search } } : {}),
      },
      include: CIRCUIT_INCLUDE,
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const circuit = await this.prisma.circuit.findUnique({
      where: { id },
      include: CIRCUIT_INCLUDE,
    });
    if (!circuit) throw new NotFoundException(`Circuit dengan ID ${id} tidak ditemukan`);
    return circuit;
  }

  async create(dto: CreateCircuitDto) {
    this.assertDifferentSites(dto.siteAId, dto.siteBId);
    await this.ensureSite(dto.siteAId, 'A');
    await this.ensureSite(dto.siteBId, 'B');
    if (dto.clientId !== undefined) await this.ensureClient(dto.clientId);
    return this.prisma.circuit.create({ data: dto, include: CIRCUIT_INCLUDE });
  }

  async update(id: number, dto: UpdateCircuitDto) {
    const existing = await this.findOne(id);
    this.assertDifferentSites(dto.siteAId ?? existing.siteAId, dto.siteBId ?? existing.siteBId);
    if (dto.siteAId !== undefined) await this.ensureSite(dto.siteAId, 'A');
    if (dto.siteBId !== undefined) await this.ensureSite(dto.siteBId, 'B');
    if (dto.clientId !== undefined) await this.ensureClient(dto.clientId);
    return this.prisma.circuit.update({ where: { id }, data: dto, include: CIRCUIT_INCLUDE });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.circuit.delete({ where: { id } });
    return { id };
  }
}