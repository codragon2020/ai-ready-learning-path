import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { generateMockPath } from '../services/mockGenerator.js';

const goalCreateSchema = z.object({
	title: z.string().min(1).max(200),
	description: z.string().min(1).max(2000),
});

const goalUpdateSchema = z.object({
	title: z.string().min(1).max(200).optional(),
	description: z.string().min(1).max(2000).optional(),
});

export async function goalRoutes(app: FastifyInstance) {
	app.get('/api/goals', { preHandler: [app.requireAuth] }, async (req) => {
		const goals = await prisma.goal.findMany({
			where: { userId: req.user.userId },
			orderBy: { updatedAt: 'desc' },
		});
		return { ok: true, goals };
	});

	app.post('/api/goals', { preHandler: [app.requireAuth] }, async (req) => {
		const body = goalCreateSchema.parse(req.body);
		const goal = await prisma.goal.create({
			data: {
				userId: req.user.userId,
				title: body.title,
				description: body.description,
			},
		});
		return { ok: true, goal };
	});

	app.get(
		'/api/goals/:goalId',
		{ preHandler: [app.requireAuth] },
		async (req, reply) => {
			const goalId = (req.params as any).goalId as string;
			const goal = await prisma.goal.findFirst({
				where: { id: goalId, userId: req.user.userId },
			});
			if (!goal) {
				reply.code(404);
				return { error: { message: 'Goal not found' } };
			}
			return { ok: true, goal };
		}
	);

	app.patch(
		'/api/goals/:goalId',
		{ preHandler: [app.requireAuth] },
		async (req, reply) => {
			const goalId = (req.params as any).goalId as string;
			const body = goalUpdateSchema.parse(req.body);

			const existing = await prisma.goal.findFirst({
				where: { id: goalId, userId: req.user.userId },
				select: { id: true },
			});

			if (!existing) {
				reply.code(404);
				return { error: { message: 'Goal not found' } };
			}

			const goal = await prisma.goal.update({
				where: { id: goalId },
				data: body,
			});

			return { ok: true, goal };
		}
	);

	app.post(
		'/api/goals/:goalId/paths/generate',
		{ preHandler: [app.requireAuth] },
		async (req, reply) => {
			const goalId = (req.params as any).goalId as string;

			const goal = await prisma.goal.findFirst({
				where: { id: goalId, userId: req.user.userId },
			});

			if (!goal) {
				reply.code(404);
				return { error: { message: 'Goal not found' } };
			}

			const latest = await prisma.pathVersion.findFirst({
				where: { goalId: goal.id },
				orderBy: { version: 'desc' },
				select: { version: true },
			});

			const nextVersion = (latest?.version ?? 0) + 1;

			const generated = generateMockPath({
				goalTitle: goal.title,
				goalDescription: goal.description,
				seedKey: `${goal.id}:${nextVersion}`,
			});

			// Persist path version
			const pathVersion = await prisma.pathVersion.create({
				data: {
					goalId: goal.id,
					version: nextVersion,
					generatorMeta: generated.path.meta,
				},
			});

			// Create entry podcast node FIRST
			const entryNode = await prisma.node.create({
				data: {
					pathVersionId: pathVersion.id,
					title: generated.path.entryPodcast.title,
					description: generated.path.entryPodcast.description,
					type: 'podcast',
					layer: 'foundations',
					estMinutes: 20,
					tags: ['path-entry', 'podcast'],
					completionCriteria: 'Auto-completed on path creation.',
					externalLink: generated.path.entryPodcast.episodeUrl,
					generatorMeta: {
						whyThisEpisode: generated.path.entryPodcast.whyThisEpisode,
						...(generated.path.entryPodcast.generatorMeta || {}),
					},
				},
			});

			// Auto-mark entry podcast as completed (no proof required)
			await prisma.progress.upsert({
				where: {
					userId_nodeId: { userId: req.user.userId, nodeId: entryNode.id },
				},
				update: {
					status: 'completed',
					completedAt: new Date(),
				},
				create: {
					userId: req.user.userId,
					nodeId: entryNode.id,
					status: 'completed',
					completedAt: new Date(),
				},
			});

			// Create the rest of nodes and map indices -> ids
			const createdNodes = [entryNode];
			for (const n of generated.path.nodes) {
				const created = await prisma.node.create({
					data: {
						pathVersionId: pathVersion.id,
						title: n.title,
						description: n.description,
						type: n.type,
						layer: n.layer,
						estMinutes: n.estMinutes,
						tags: n.tags,
						completionCriteria: n.completionCriteria,
						externalLink: n.externalLink,
						generatorMeta: n.generatorMeta,
					},
				});
				createdNodes.push(created);
			}

			// Create edges (shift indices by +1 because index 0 is podcast entry)
			for (const e of generated.path.edges) {
				const source = createdNodes[e.sourceIndex + 1];
				const target = createdNodes[e.targetIndex + 1];
				if (!source || !target) continue;

				await prisma.edge.create({
					data: {
						pathVersionId: pathVersion.id,
						sourceNodeId: source.id,
						targetNodeId: target.id,
						relationType: e.relationType,
					},
				});
			}

			return {
				ok: true,
				pathVersionId: pathVersion.id,
				version: pathVersion.version,
			};
		}
	);
}
