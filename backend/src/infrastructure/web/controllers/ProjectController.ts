import { Request, Response } from 'express';
import { ProjectUseCases } from '../../../application/use-cases/ProjectUseCases';
import { Project } from '../../../domain/entities';
import { NotFoundError } from '../../../domain/errors/AppError';
import { publicSkillReferences } from './publicSkillReferences';

function projectPublicMedia(project: Project) {
    const hidden = new Set(project.hiddenGalleryUrls ?? []);
    const visibleGallery = (project.galleryUrls ?? []).filter((url) => !hidden.has(url));
    const visibleImageUrl =
        project.imageUrl && !hidden.has(project.imageUrl)
            ? project.imageUrl
            : visibleGallery[0] ?? null;

    return {
        imageUrl: visibleImageUrl,
        galleryUrls: visibleGallery,
    };
}

export class ProjectController {
    constructor(private projectUseCases: ProjectUseCases) { }

    getAllProjects = async (req: Request, res: Response): Promise<void> => {
        const includeDeleted = req.query.deleted === 'true';
        const projects = await this.projectUseCases.getAllProjects(includeDeleted);
        if (req.user?.role === 'ADMIN') {
            res.json({ status: 'success', data: projects });
            return;
        }
        const publicProjects = projects.filter(project => project.status !== 'DRAFT').map((fullProject) => {
            const { caseStudy, hiddenGalleryUrls: _hidden, ...project } = fullProject;
            void _hidden;
            return {
                ...project,
                ...projectPublicMedia(fullProject),
                hasCaseStudy: !!caseStudy,
                skills: publicSkillReferences(project.skills),
            };
        });
        res.json({ status: 'success', data: publicProjects });
    }

    getProjectById = async (req: Request, res: Response): Promise<void> => {
        const project = await this.projectUseCases.getProjectById(req.params.id as string);
        if (req.user?.role !== 'ADMIN' && project.status === 'DRAFT') {
            throw new NotFoundError('Proyecto no encontrado');
        }
        if (req.user?.role === 'ADMIN') {
            res.json({ status: 'success', data: project });
            return;
        }
        const { hiddenGalleryUrls: _hidden, ...publicProject } = project;
        void _hidden;
        res.json({
            status: 'success',
            data: {
                ...publicProject,
                ...projectPublicMedia(project),
                skills: publicSkillReferences(project.skills),
            },
        });
    }

    createProject = async (req: Request, res: Response): Promise<void> => {
        const project = await this.projectUseCases.createProject(req.body);
        res.status(201).json({ status: 'success', data: project });
    }

    updateProject = async (req: Request, res: Response): Promise<void> => {
        const project = await this.projectUseCases.updateProject(req.params.id as string, req.body);
        res.json({ status: 'success', data: project });
    }

    deleteProject = async (req: Request, res: Response): Promise<void> => {
        await this.projectUseCases.deleteProject(req.params.id as string);
        res.status(204).send();
    }

    softDeleteProject = async (req: Request, res: Response): Promise<void> => {
        await this.projectUseCases.softDeleteProject(req.params.id as string);
        res.status(204).send();
    }

    restoreProject = async (req: Request, res: Response): Promise<void> => {
        await this.projectUseCases.restoreProject(req.params.id as string);
        res.status(204).send();
    }
}
