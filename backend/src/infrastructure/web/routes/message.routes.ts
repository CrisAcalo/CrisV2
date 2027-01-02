import { Router } from 'express';
import { MessageController } from '../controllers/MessageController';
import { MessageUseCases } from '../../../application/use-cases/MessageUseCases';
import { PrismaMessageRepository } from '../../database/prisma/PrismaMessageRepository';
import { validateRequest } from '../middlewares/validateRequest';
import { rejectContactHoneypot, verifyContactTurnstile } from '../middlewares/verifyContactTurnstile';
import { createMessageSchema, updateMessageSchema, getMessageByIdSchema, deleteMessageSchema, searchMessagesSchema } from '../middlewares/validators/message.validator';
import { authGuard, requireRole } from '../middlewares/authGuard';

const router = Router();

const messageRepository = new PrismaMessageRepository();
const messageUseCases = new MessageUseCases(messageRepository);
const messageController = new MessageController(messageUseCases);

/**
 * @swagger
 * components:
 *   schemas:
 *     Message:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         senderName:
 *           type: string
 *         senderEmail:
 *           type: string
 *           format: email
 *         subject:
 *           type: string
 *         content:
 *           type: string
 *         isRead:
 *           type: boolean
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

// Public Route (Contact Form Submission)

/**
 * @swagger
 * /api/messages:
 *   post:
 *     summary: Submit a new contact message
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - senderName
 *               - senderEmail
 *               - subject
 *               - content
 *             properties:
 *               senderName:
 *                 type: string
 *               senderEmail:
 *                 type: string
 *                 format: email
 *               subject:
 *                 type: string
 *               content:
 *                 type: string
 *               submissionId:
 *                 type: string
 *                 format: uuid
 *                 description: Reuse this UUID only for retries of the same message, with a fresh verification token. Omission creates an independent message.
 *               turnstileToken:
 *                 type: string
 *                 maxLength: 2048
 *                 description: Required in production
 *     responses:
 *       201:
 *         description: Receipt for the saved message. Retries return the same ID without sending another notification.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       format: uuid
 *                 notification:
 *                   type: string
 *                   enum: [accepted, failed, disabled, unknown]
 *                   description: Unknown means the message is saved but the notification result is not available.
 *       400:
 *         description: Validation Error
 *       403:
 *         description: Verification token missing or rejected
 *       409:
 *         description: Submission ID already used for different message fields
 *       503:
 *         description: Contact form unavailable
 */
router.post('/', validateRequest(createMessageSchema), rejectContactHoneypot, verifyContactTurnstile, messageController.createMessage);

// Protected Routes (Admin Only)
const requireAdmin = requireRole('ADMIN');

/**
 * @swagger
 * /api/messages:
 *   get:
 *     summary: Retrieve message headers and counts
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, maximum: 1000000, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 50, default: 10 } }
 *       - { in: query, name: deleted, schema: { type: boolean, default: false } }
 *       - { in: query, name: unread, schema: { type: boolean, default: false } }
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Message headers without content in data, plus pagination (page, limit, total, unread, pages)
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get('/', authGuard, requireAdmin, messageController.getMessages);

/**
 * @swagger
 * /api/messages/search:
 *   post:
 *     summary: Search sender, subject and content with the same query filters as GET /api/messages
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [search]
 *             properties:
 *               search: { type: string, minLength: 1, maxLength: 200 }
 *     responses:
 *       200:
 *         description: Matching message headers and pagination
 */
router.post('/search', authGuard, requireAdmin, validateRequest(searchMessagesSchema), messageController.getMessages);

/**
 * @swagger
 * /api/messages/{id}:
 *   get:
 *     summary: Retrieve a message by ID
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Message found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *       404:
 *         description: Message not found
 */
router.get('/:id', authGuard, requireAdmin, validateRequest(getMessageByIdSchema), messageController.getMessageById);

/**
 * @swagger
 * /api/messages/{id}:
 *   patch:
 *     summary: Update an existing message (e.g. mark as read)
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               isRead:
 *                 type: boolean
 *     responses:
 *       204:
 *         description: Updated successfully
 *       404:
 *         description: Message not found
 */
router.patch('/:id', authGuard, requireAdmin, validateRequest(updateMessageSchema), messageController.updateMessage);

/**
 * @swagger
 * /api/messages/{id}:
 *   delete:
 *     summary: Permanently delete a message already in trash
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Deleted successfully
 *       404:
 *         description: Message not found
 */
router.delete('/:id', authGuard, requireAdmin, validateRequest(deleteMessageSchema), messageController.deleteMessage);

/**
 * @swagger
 * /api/messages/{id}/soft-delete:
 *   patch:
 *     summary: Soft delete a message
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Soft deleted successfully
 *       404:
 *         description: Message not found
 */
router.patch('/:id/soft-delete', authGuard, requireAdmin, validateRequest(deleteMessageSchema), messageController.softDeleteMessage);

/**
 * @swagger
 * /api/messages/{id}/restore:
 *   patch:
 *     summary: Restore a soft-deleted message
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Restored successfully
 *       404:
 *         description: Message not found
 */
router.patch('/:id/restore', authGuard, requireAdmin, validateRequest(deleteMessageSchema), messageController.restoreMessage);

export default router;
