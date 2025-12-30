import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';

const progressUpsertSchema = z.object({
	status: z.enum(['not_started', 'in_progress', 'completed']),
});

export async function progressRoutes(app: FastifyInstance) {
	app.put(
		'/api/nodes/:nodeId/progress',
		{ preHandler: [app.requireAuth] },
		async (
			req: FastifyRequest<{ Params: { nodeId: string } }>,
			reply: FastifyReply
		) => {
			const { nodeId } = req.params;
			const body = progressUpsertSchema.parse(req.body);

			const node = await prisma.node.findFirst({
				where: {
					id: nodeId,
					pathVersion: { goal: { userId: req.user.userId } },
				},
				select: { id: true, type: true },
			});

			if (!node) {
				reply.code(404);
				return { error: { message: 'Node not found' } };
			}

			// Podcast node proof is not required; allow completed.
			const now = new Date();

			const progress = await prisma.progress.upsert({
				where: { userId_nodeId: { userId: req.user.userId, nodeId } },
				update: {
					status: body.status,
					startedAt: body.status !== 'not_started' ? now : null,
					completedAt: body.status === 'completed' ? now : null,
				},
				create: {
					userId: req.user.userId,
					nodeId,
					status: body.status,
					startedAt: body.status !== 'not_started' ? now : null,
					completedAt: body.status === 'completed' ? now : null,
				},
			});

			return { ok: true, progress };
		}
	);
}
