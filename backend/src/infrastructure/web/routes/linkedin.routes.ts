import { Router } from 'express';
import { LinkedInController } from '../controllers/LinkedInController';
import { validateRequest } from '../middlewares/validateRequest';
import { linkedInPreviewSchema, syncLinkedInSchema } from '../middlewares/validators/linkedin.validator';

const router = Router();

// Mounted behind authGuard and requireRole('ADMIN') in app.ts.
/**
 * @swagger
 * /api/admin/linkedin/preview/{section}:
 *   post:
 *     summary: Preview a LinkedIn section without committing records
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: section, required: true, schema: { type: string, enum: [experiences, educations, certificates] } }
 *     responses:
 *       200:
 *         description: Session-bound preview, valid for ten minutes
 * /api/admin/linkedin/sync/{section}:
 *   post:
 *     summary: Confirm selected rows from a LinkedIn preview
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: section, required: true, schema: { type: string, enum: [experiences, educations, certificates] } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [previewId, selections]
 *             properties:
 *               previewId: { type: string, format: uuid }
 *               selections:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 200
 *                 items:
 *                   type: object
 *                   required: [index, target]
 *                   properties:
 *                     index: { type: integer, minimum: 0 }
 *                     target: { type: string, description: "Existing import UUID or create" }
 *     responses:
 *       200:
 *         description: Counts of created and linked records
 *       409:
 *         description: Preview expired or data changed
 */
router.post('/preview/:section', validateRequest(linkedInPreviewSchema), LinkedInController.preview);
router.post('/sync/:section', validateRequest(syncLinkedInSchema), LinkedInController.sync);

export default router;
