import { Request, Response } from 'express';
import type { Section } from '../../../domain/repositories/ILinkedInSyncRepository';
import { SyncLinkedInDataUseCase } from '../../../application/use-cases/SyncLinkedInDataUseCase';
import { LinkedInService } from '../../services/LinkedInService';
import { PrismaLinkedInSyncRepository } from '../../database/prisma/PrismaLinkedInSyncRepository';
import { PrismaSystemConfigurationRepository } from '../../database/prisma/PrismaSystemConfigurationRepository';

const linkedInService = new LinkedInService();
const linkedInSyncRepository = new PrismaLinkedInSyncRepository();
const configRepository = new PrismaSystemConfigurationRepository();
const syncLinkedInDataUseCase = new SyncLinkedInDataUseCase(linkedInService, linkedInSyncRepository, configRepository);

export class LinkedInController {
    static async preview(req: Request, res: Response) {
        const data = await syncLinkedInDataUseCase.preview(req.user!.tokenHash, req.params.section as Section);
        res.json({ status: 'success', data });
    }

    static async sync(req: Request, res: Response) {
        const { previewId, selections } = req.body;
        const data = await syncLinkedInDataUseCase.confirm(req.user!.tokenHash, req.params.section as Section, previewId, selections);
        res.json({ status: 'success', data });
    }
}
