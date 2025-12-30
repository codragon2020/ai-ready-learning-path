import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';

export async function pathRoutes(app: FastifyInstance) {
	app.get(
		'/api/goals/:goalId/paths',
		{ preHandler: [app.requireAuth] },
		async (req) => {
			const goalId = (req.params as any).goalId as string;

			const versions = await prisma.pathVersion.findMany({
				where: { goalId, goal: { userId: req.user.userId } },
				orderBy: { version: 'desc' },
				select: {
					id: true,
					version: true,
					createdAt: true,
					generatorMeta: true,
				},
			});

			return { ok: true, versions };
		}
	);

	app.get(
		'/api/paths/:pathVersionId',
		{ preHandler: [app.requireAuth] },
		async (req, reply) => {
			const pathVersionId = (req.params as any).pathVersionId as string;

			const path = await prisma.pathVersion.findFirst({
				where: { id: pathVersionId, goal: { userId: req.user.userId } },
				include: {
					nodes: true,
					edges: true,
				},
			});

			if (!path) {
				reply.code(404);
				return { error: { message: 'Path not found' } };
			}

			const progress = await prisma.progress.findMany({
				where: { userId: req.user.userId, node: { pathVersionId } },
			});

			return { ok: true, path, progress };
		}
	);

	app.post(
		'/api/paths/:pathVersionId/resources',
		{ preHandler: [app.requireAuth] },
		async (req, reply) => {
			const schema = z.object({
				title: z.string().min(1).max(200),
				description: z.string().min(1).max(2000),
				externalLink: z.string().url().max(2000),
				layer: z.enum(['foundations', 'core', 'applied', 'advanced']),
				prereqNodeId: z.string().min(1).optional(),
			});
			const body = schema.parse(req.body);
			const pathVersionId = (req.params as any).pathVersionId as string;

			const path = await prisma.pathVersion.findFirst({
				where: { id: pathVersionId, goal: { userId: req.user.userId } },
				select: { id: true },
			});
			if (!path) {
				reply.code(404);
				return { error: { message: 'Path not found' } };
			}

			if (body.prereqNodeId) {
				const prereq = await prisma.node.findFirst({
					where: {
						id: body.prereqNodeId,
						pathVersionId,
					},
					select: { id: true },
				});
				if (!prereq) {
					reply.code(400);
					return {
						error: { message: 'Prerequisite node not found in this path' },
					};
				}
			}

			const created = await prisma.$transaction(async (tx) => {
				const node = await tx.node.create({
					data: {
						pathVersionId,
						title: body.title,
						description: body.description,
						type: 'resource',
						layer: body.layer,
						estMinutes: 30,
						tags: ['custom', 'resource'],
						completionCriteria:
							'Review the resource and write a short summary note.',
						externalLink: body.externalLink,
						generatorMeta: { source: 'user' },
					},
				});

				let edge = null as null | { id: string };
				if (body.prereqNodeId) {
					edge = await tx.edge.create({
						data: {
							pathVersionId,
							sourceNodeId: body.prereqNodeId,
							targetNodeId: node.id,
							relationType: 'prerequisite_of',
						},
					});
				}

				return { node, edge };
			});

			return { ok: true, node: created.node, edge: created.edge };
		}
	);
}
