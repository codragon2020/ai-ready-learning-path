import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';

const artifactCreateSchema = z.object({
	nodeId: z.string().min(1),
	kind: z.enum(['link', 'note']),
	url: z.string().url().optional(),
	noteText: z.string().min(1).optional(),
});

export async function artifactRoutes(app: FastifyInstance) {
	app.get('/api/artifacts', { preHandler: [app.requireAuth] }, async (req) => {
		const artifacts = await prisma.artifact.findMany({
			where: { userId: req.user.userId },
			orderBy: { createdAt: 'desc' },
		});
		return { ok: true, artifacts };
	});

	app.post(
		'/api/artifacts',
		{ preHandler: [app.requireAuth] },
		async (req, reply) => {
			const body = artifactCreateSchema.parse(req.body);

			const node = await prisma.node.findFirst({
				where: {
					id: body.nodeId,
					pathVersion: { goal: { userId: req.user.userId } },
				},
				select: { id: true, type: true },
			});

			if (!node) {
				reply.code(404);
				return { error: { message: 'Node not found' } };
			}

			if (node.type === 'podcast') {
				reply.code(400);
				return { error: { message: 'Podcast nodes do not accept artifacts.' } };
			}

			const artifact = await prisma.artifact.create({
				data: {
					userId: req.user.userId,
					nodeId: body.nodeId,
					kind: body.kind,
					url: body.url,
					noteText: body.noteText,
				},
			});

			return { ok: true, artifact };
		}
	);
}
