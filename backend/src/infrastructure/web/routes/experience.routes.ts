import { Router } from 'express';
import { ExperienceController } from '../controllers/ExperienceController';
import { ExperienceUseCases } from '../../../application/use-cases/ExperienceUseCases';
import { PrismaExperienceRepository } from '../../database/prisma/PrismaExperienceRepository';
import { validateRequest } from '../middlewares/validateRequest';
import { createExperienceSchema, updateExperienceSchema, getExperienceByIdSchema, deleteExperienceSchema } from '../middlewares/validators/experience.validator';
import { authGuard, optionalAuth, requireAdminForDeleted, requireRole } from '../middlewares/authGuard';

const router = Router();

const experienceRepository = new PrismaExperienceRepository();
const experienceUseCases = new ExperienceUseCases(experienceRepository);
const experienceController = new ExperienceController(experienceUseCases);

/**
 * @swagger
 * components:
 *   schemas:
 *     ExperienceProjectLinks:
 *       type: array
 *       description: Omit to keep associations or send an empty list to unlink all projects.
 *       items:
 *         type: object
 *         required: [projectId]
 *         properties:
 *           projectId: { type: string, format: uuid }
 *           note: { type: string, nullable: true, maxLength: 240 }
 *     Experience:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         role:
 *           type: string
 *         company:
 *           type: string
 *         startDate:
 *           type: string
 *           format: date-time
 *         endDate:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         description:
 *           type: string
 *           nullable: true
 *         isImportedFromLinkedIn:
 *           type: boolean
 *         projects:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id: { type: string, format: uuid }
 *               title: { type: string }
 *               note: { type: string, nullable: true }
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/experiences:
 *   get:
 *     summary: Retrieve all experiences
 *     tags: [Experiences]
 *     responses:
 *       200:
 *         description: A list of experiences
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Experience'
 */
router.get('/', optionalAuth, requireAdminForDeleted, experienceController.getAllExperiences);

/**
 * @swagger
 * /api/experiences/{id}:
 *   get:
 *     summary: Retrieve an experience by ID
 *     tags: [Experiences]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Experience found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Experience'
 *       404:
 *         description: Experience not found
 */
router.get('/:id', optionalAuth, validateRequest(getExperienceByIdSchema), experienceController.getExperienceById);

// Protected Routes (Admin Only)
const requireAdmin = requireRole('ADMIN');

/**
 * @swagger
 * /api/experiences:
 *   post:
 *     summary: Create a new experience
 *     tags: [Experiences]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - role
 *               - company
 *               - startDate
 *               - isImportedFromLinkedIn
 *             properties:
 *               projectLinks:
 *                 $ref: '#/components/schemas/ExperienceProjectLinks'
 *               role:
 *                 type: string
 *               company:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               description:
 *                 type: string
 *               isImportedFromLinkedIn:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Created successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.post('/', authGuard, requireAdmin, validateRequest(createExperienceSchema), experienceController.createExperience);

/**
 * @swagger
 * /api/experiences/{id}:
 *   patch:
 *     summary: Update an existing experience
 *     tags: [Experiences]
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
 *               projectLinks:
 *                 $ref: '#/components/schemas/ExperienceProjectLinks'
 *               role:
 *                 type: string
 *               company:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Updated successfully
 *       404:
 *         description: Experience not found
 */
router.patch('/:id', authGuard, requireAdmin, validateRequest(updateExperienceSchema), experienceController.updateExperience);

/**
 * @swagger
 * /api/experiences/{id}:
 *   delete:
 *     summary: Hard delete an experience
 *     tags: [Experiences]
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
 *         description: Experience not found
 */
router.delete('/:id', authGuard, requireAdmin, validateRequest(deleteExperienceSchema), experienceController.deleteExperience);

/**
 * @swagger
 * /api/experiences/{id}/soft-delete:
 *   patch:
 *     summary: Soft delete an experience
 *     tags: [Experiences]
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
 *         description: Experience not found
 */
router.patch('/:id/soft-delete', authGuard, requireAdmin, validateRequest(deleteExperienceSchema), experienceController.softDeleteExperience);

/**
 * @swagger
 * /api/experiences/{id}/restore:
 *   patch:
 *     summary: Restore a soft-deleted experience
 *     tags: [Experiences]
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
 *         description: Experience not found
 */
router.patch('/:id/restore', authGuard, requireAdmin, validateRequest(deleteExperienceSchema), experienceController.restoreExperience);

export default router;
