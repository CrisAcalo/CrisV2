import { Request, Response } from 'express';
import { MessageUseCases } from '../../../application/use-cases/MessageUseCases';
import { BadRequestError } from '../../../domain/errors/AppError';
import { inboxQuery } from '../middlewares/validators/message.validator';

export class MessageController {
    constructor(private messageUseCases: MessageUseCases) { }

    getMessages = async (req: Request, res: Response): Promise<void> => {
        const query = inboxQuery.safeParse(req.query);
        if (!query.success) throw new BadRequestError('Parámetros de bandeja no válidos');
        const page = await this.messageUseCases.getMessages({
            ...query.data, search: req.method === 'POST' ? req.body.search : undefined,
        });
        res.json({ status: 'success', ...page });
    }

    getMessageById = async (req: Request, res: Response): Promise<void> => {
        const message = await this.messageUseCases.getMessageById(req.params.id as string);
        res.json({ status: 'success', data: message });
    }

    createMessage = async (req: Request, res: Response): Promise<void> => {
        // Only map allowed fields for security in creation
        const { message, notification } = await this.messageUseCases.createMessage({
            senderName: req.body.senderName,
            senderEmail: req.body.senderEmail,
            subject: req.body.subject,
            content: req.body.content
        }, req.body.submissionId);
        res.status(201).json({ status: 'success', data: { id: message.id }, notification });
    }

    updateMessage = async (req: Request, res: Response): Promise<void> => {
        await this.messageUseCases.updateMessage(req.params.id as string, req.body);
        res.status(204).send();
    }

    deleteMessage = async (req: Request, res: Response): Promise<void> => {
        await this.messageUseCases.deleteMessage(req.params.id as string);
        res.status(204).send();
    }

    softDeleteMessage = async (req: Request, res: Response): Promise<void> => {
        await this.messageUseCases.softDeleteMessage(req.params.id as string);
        res.status(204).send();
    }

    restoreMessage = async (req: Request, res: Response): Promise<void> => {
        await this.messageUseCases.restoreMessage(req.params.id as string);
        res.status(204).send();
    }
}
