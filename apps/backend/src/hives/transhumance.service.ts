import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ApiaryScopeFilter } from '../interface/request-with.apiary';
import {
  apiaryReadScope,
  apiaryWriteAccessWhere,
  apiaryWriteScope,
} from '../common';
import { CustomLoggerService } from '../logger/logger.service';
import {
  CreateHiveTranshumance,
  UpdateHiveTranshumance,
} from 'shared-schemas';

const apiaryInclude = {
  apiary: {
    select: { id: true, name: true, latitude: true, longitude: true },
  },
} as const;

@Injectable()
export class TranshumanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: CustomLoggerService,
  ) {
    this.logger.setContext('TranshumanceService');
  }

  private async assertHiveAccess(
    hiveId: string,
    filter: ApiaryScopeFilter,
    write: boolean,
  ): Promise<void> {
    const hive = await this.prisma.hive.findFirst({
      where: {
        id: hiveId,
        apiary: write ? apiaryWriteScope(filter) : apiaryReadScope(filter),
      },
      select: { id: true },
    });
    if (!hive) {
      throw new NotFoundException(
        `Hive with id ${hiveId} not found or you cannot access it`,
      );
    }
  }

  private async assertApiaryWritable(
    apiaryId: string,
    filter: ApiaryScopeFilter,
  ): Promise<void> {
    const apiary = await this.prisma.apiary.findFirst({
      where: { id: apiaryId, ...apiaryWriteAccessWhere(filter.userId) },
      select: { id: true },
    });
    if (!apiary) {
      throw new NotFoundException(
        `Apiary with id ${apiaryId} not found or you cannot use it`,
      );
    }
  }

  async findAll(hiveId: string, filter: ApiaryScopeFilter) {
    await this.assertHiveAccess(hiveId, filter, false);
    return this.prisma.hiveTranshumance.findMany({
      where: { hiveId },
      orderBy: { arrivedAt: 'asc' },
      include: apiaryInclude,
    });
  }

  async create(
    hiveId: string,
    dto: CreateHiveTranshumance,
    filter: ApiaryScopeFilter,
  ) {
    await this.assertHiveAccess(hiveId, filter, true);
    if (dto.apiaryId) {
      await this.assertApiaryWritable(dto.apiaryId, filter);
    }
    const arrivedAt = new Date(dto.arrivedAt);
    const departedAt = dto.departedAt ? new Date(dto.departedAt) : null;

    return this.prisma.$transaction(async (tx) => {
      if (!departedAt) {
        const previous = await tx.hiveTranshumance.findFirst({
          where: { hiveId, departedAt: null },
          orderBy: { arrivedAt: 'desc' },
        });
        if (previous && arrivedAt.getTime() >= previous.arrivedAt.getTime()) {
          await tx.hiveTranshumance.update({
            where: { id: previous.id },
            data: { departedAt: arrivedAt },
          });
        }
      }
      return tx.hiveTranshumance.create({
        data: {
          hiveId,
          apiaryId: dto.apiaryId ?? null,
          locationName: dto.locationName,
          latitude: dto.latitude,
          longitude: dto.longitude,
          arrivedAt,
          departedAt,
          notes: dto.notes ?? null,
        },
        include: apiaryInclude,
      });
    });
  }

  async update(
    hiveId: string,
    transhumanceId: string,
    dto: UpdateHiveTranshumance,
    filter: ApiaryScopeFilter,
  ) {
    await this.assertHiveAccess(hiveId, filter, true);
    const existing = await this.prisma.hiveTranshumance.findFirst({
      where: { id: transhumanceId, hiveId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException(
        `Transhumance ${transhumanceId} not found for hive ${hiveId}`,
      );
    }
    if (dto.apiaryId) {
      await this.assertApiaryWritable(dto.apiaryId, filter);
    }

    return this.prisma.hiveTranshumance.update({
      where: { id: transhumanceId },
      data: {
        ...(dto.apiaryId !== undefined && { apiaryId: dto.apiaryId }),
        ...(dto.locationName !== undefined && {
          locationName: dto.locationName,
        }),
        ...(dto.latitude !== undefined && { latitude: dto.latitude }),
        ...(dto.longitude !== undefined && { longitude: dto.longitude }),
        ...(dto.arrivedAt !== undefined && {
          arrivedAt: new Date(dto.arrivedAt),
        }),
        ...(dto.departedAt !== undefined && {
          departedAt: dto.departedAt ? new Date(dto.departedAt) : null,
        }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
      },
      include: apiaryInclude,
    });
  }

  async remove(
    hiveId: string,
    transhumanceId: string,
    filter: ApiaryScopeFilter,
  ): Promise<{ success: true }> {
    await this.assertHiveAccess(hiveId, filter, true);
    const result = await this.prisma.hiveTranshumance.deleteMany({
      where: { id: transhumanceId, hiveId },
    });
    if (result.count === 0) {
      throw new NotFoundException(
        `Transhumance ${transhumanceId} not found for hive ${hiveId}`,
      );
    }
    return { success: true };
  }
}
