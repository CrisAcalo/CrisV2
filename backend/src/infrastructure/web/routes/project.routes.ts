import { Router } from 'express';
import { ProjectController } from '../controllers/ProjectController';
import { ProjectUseCases } from '../../../application/use-cases/ProjectUseCases';
import { PrismaProjectRepository } from '../../database/prisma/PrismaProjectRepository';
import { validateRequest } from '../middlewares/validateRequest';
import { createProjectSchema, updateProjectSchema, getProjectByIdSchema, deleteProjectSchema } from '../middlewares/validators/project.validator';
import { authGuard, optionalAuth, requireAdminForDeleted, requireRole } from '../middlewares/authGuard';

const router = Router();

const projectRepository = new PrismaProjectRepository();
const projectUseCases = new ProjectUseCases(projectRepository);
const projectController = new ProjectController(projectUseCases);

/**
 * @swagger
 * components:
 *   schemas:
 *     ProjectCaseStudy:
 *       type: object
 *       nullable: true
 *       properties:
 *         problem:
 *           type: string
 *           maxLength: 1500
 *         contribution:
 *           type: string
 *           maxLength: 1500
 *         decision:
 *           type: string
 *           maxLength: 1500
 *         outcome:
 *           type: string
 *           maxLength: 1500
 *     ProjectImage:
 *       type: object
 *       additionalProperties: false
 *       required: [url]
 *       properties:
 *         url: { type: string }
 *         hidden: { type: boolean, default: false }
 *     ProjectWrite:
 *       type: object
 *       description: Maximum 16384 UTF-8 bytes for the complete JSON body.
 *       properties:
 *         media:
 *           type: object
 *           description: Replaces all project images. Cannot be combined with imageUrl, galleryUrls or hiddenGalleryUrls.
 *           required: [gallery, cover]
 *           additionalProperties: false
 *           properties:
 *             gallery:
 *               type: array
 *               maxItems: 30
 *               items:
 *                 $ref: '#/components/schemas/ProjectImage'
 *             cover:
 *               description: Zero-based gallery index, separate image, or null for no cover.
 *               oneOf:
 *                 - { type: integer, minimum: 0, maximum: 29, nullable: true }
 *                 - $ref: '#/components/schemas/ProjectImage'
 *         title:
 *           type: string
 *         description:
 *           type: string
 *         imageUrl:
 *           type: string
 *           nullable: true
 *           description: Public https:// URL or static path under /projects/<slug>/<file>.webp
 *         galleryUrls:
 *           type: array
 *           maxItems: 30
 *           items:
 *             type: string
 *           description: Additional project screenshots stored for the showcase gallery.
 *         hiddenGalleryUrls:
 *           type: array
 *           maxItems: 30
 *           items:
 *             type: string
 *           description: Subset of project image URLs hidden from public portfolio responses while preserved for admin toggling.
 *         repoUrl:
 *           type: string
 *           nullable: true
 *         liveUrl:
 *           type: string
 *           nullable: true
 *         skillIds:
 *           type: array
 *           items:
 *             type: string
 *             format: uuid
 *         status:
 *           type: string
 *           enum: [DRAFT, PUBLISHED, FEATURED, PRIMARY]
 *           description: Visibility state. DRAFT is admin-only, PUBLISHED appears in /proyectos, FEATURED appears in home and /proyectos, PRIMARY leads both and demotes any prior PRIMARY to FEATURED.
 *         isPublished:
 *           type: boolean
 *         isFeatured:
 *           type: boolean
 *           description: Legacy alias for PRIMARY status; synced automatically with status.
 *         caseStudy:
 *           $ref: '#/components/schemas/ProjectCaseStudy'
 *     Project:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         title:
 *           type: string
 *         description:
 *           type: string
 *         imageUrl:
 *           type: string
 *           nullable: true
 *         galleryUrls:
 *           type: array
 *           items:
 *             type: string
 *         hiddenGalleryUrls:
 *           type: array
 *           items:
 *             type: string
 *           description: Returned only to authenticated ADMIN users; hidden images are omitted from public responses.
 *         skills:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *                 format: uuid
 *               name:
 *                 type: string
 *         repoUrl:
 *           type: string
 *           nullable: true
 *         liveUrl:
 *           type: string
 *           nullable: true
 *         status:
 *           type: string
 *           enum: [DRAFT, PUBLISHED, FEATURED, PRIMARY]
 *         isPublished:
 *           type: boolean
 *         isFeatured:
 *           type: boolean
 *         caseStudy:
 *           $ref: '#/components/schemas/ProjectCaseStudy'
 *         hasCaseStudy:
 *           type: boolean
 *           description: Included in the public list. The full case study is in the project detail.
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/projects:
 *   get:
 *     summary: Retrieve projects, with the featured project first
 *     tags: [Projects]
 *     responses:
 *       200:
 *         description: A list of projects
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Project'
 */
router.get('/', optionalAuth, requireAdminForDeleted, projectController.getAllProjects);

/**
 * @swagger
 * /api/projects/{id}:
 *   get:
 *     summary: Retrieve a project by ID
 *     tags: [Projects]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Project found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Project'
 *       404:
 *         description: Project not found
 */
router.get('/:id', optionalAuth, validateRequest(getProjectByIdSchema), projectController.getProjectById);

// Protected Routes (Admin Only)
const requireAdmin = requireRole('ADMIN');

/**
 * @swagger
 * /api/projects:
 *   post:
 *     summary: Create a new project
 *     tags: [Projects]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: '#/components/schemas/ProjectWrite'
 *               - type: object
 *                 required: [title]
 *     responses:
 *       201:
 *         description: Created successfully
 *       413:
 *         description: JSON body exceeds 16384 bytes
 *       400:
 *         description: Invalid fields or attempt to feature a draft
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.post('/', authGuard, requireAdmin, validateRequest(createProjectSchema), projectController.createProject);

/**
 * @swagger
 * /api/projects/{id}:
 *   patch:
 *     summary: Update an existing project
 *     tags: [Projects]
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
 *             $ref: '#/components/schemas/ProjectWrite'
 *     responses:
 *       200:
 *         description: Updated successfully
 *       413:
 *         description: JSON body exceeds 16384 bytes
 *       400:
 *         description: Invalid fields or attempt to feature a draft
 *       404:
 *         description: Project not found
 */
router.patch('/:id', authGuard, requireAdmin, validateRequest(updateProjectSchema), projectController.updateProject);

/**
 * @swagger
 * /api/projects/{id}:
 *   delete:
 *     summary: Hard delete a project
 *     tags: [Projects]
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
 *         description: Project not found
 */
router.delete('/:id', authGuard, requireAdmin, validateRequest(deleteProjectSchema), projectController.deleteProject);

/**
 * @swagger
 * /api/projects/{id}/soft-delete:
 *   patch:
 *     summary: Soft delete a project
 *     tags: [Projects]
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
 *         description: Project not found
 */
router.patch('/:id/soft-delete', authGuard, requireAdmin, validateRequest(deleteProjectSchema), projectController.softDeleteProject);

/**
 * @swagger
 * /api/projects/{id}/restore:
 *   patch:
 *     summary: Restore a soft-deleted project
 *     tags: [Projects]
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
 *         description: Project not found
 */
router.patch('/:id/restore', authGuard, requireAdmin, validateRequest(deleteProjectSchema), projectController.restoreProject);

export default router;
