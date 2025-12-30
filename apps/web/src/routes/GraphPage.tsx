import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactFlow, {
	Background,
	Controls,
	type Edge,
	type Node,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { api } from '../lib/api';
import { useAuthStore } from '../state/authStore';

type NodeRecord = {
	id: string;
	title: string;
	description: string;
	type: string;
	layer: string;
	estMinutes: number;
	completionCriteria: string;
	externalLink?: string | null;
	generatorMeta: any;
};

function layerIndex(layer: string): number {
	switch (layer) {
		case 'foundations':
			return 0;
		case 'core':
			return 1;
		case 'applied':
			return 2;
		case 'advanced':
			return 3;
		default:
			return 0;
	}
}

export default function GraphPage() {
	const { pathVersionId } = useParams();
	const navigate = useNavigate();
	const { setUserId } = useAuthStore();

	const [error, setError] = useState<string | null>(null);
	const [pathTitle, setPathTitle] = useState<string>('');
	const [nodesRaw, setNodesRaw] = useState<NodeRecord[]>([]);
	const [edgesRaw, setEdgesRaw] = useState<
		Array<{
			id: string;
			sourceNodeId: string;
			targetNodeId: string;
			relationType: string;
		}>
	>([]);
	const [progressMap, setProgressMap] = useState<Record<string, string>>({});

	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [resourceTitle, setResourceTitle] = useState('');
	const [resourceDescription, setResourceDescription] = useState('');
	const [resourceUrl, setResourceUrl] = useState('');
	const [resourceLayer, setResourceLayer] = useState<
		'foundations' | 'core' | 'applied' | 'advanced'
	>('foundations');
	const [isAddingResource, setIsAddingResource] = useState(false);

	async function refreshPath() {
		if (!pathVersionId) return;
		const r: any = await api.getPath(pathVersionId);
		setNodesRaw(r.path.nodes);
		setEdgesRaw(r.path.edges);
		setPathTitle(`Path v${r.path.version}`);
		const pm: Record<string, string> = {};
		for (const p of r.progress || []) pm[p.nodeId] = p.status;
		setProgressMap(pm);
	}

	useEffect(() => {
		api
			.me()
			.then((r) => setUserId(r.userId))
			.catch(() => navigate('/login'));
	}, [navigate, setUserId]);

	useEffect(() => {
		if (!pathVersionId) return;
		refreshPath().catch((e: any) =>
			setError(e?.error?.message || 'Failed to load path')
		);
	}, [pathVersionId]);

	async function addResource() {
		if (!pathVersionId) return;
		setError(null);
		try {
			const title = resourceTitle.trim();
			const description = resourceDescription.trim();
			const externalLink = resourceUrl.trim();
			if (!title || !description || !externalLink) {
				setError('Please provide a resource title, description, and URL.');
				return;
			}
			setIsAddingResource(true);
			await api.addPathResource(pathVersionId, {
				title,
				description,
				externalLink,
				layer: resourceLayer,
				prereqNodeId: selectedId || undefined,
			});
			setResourceTitle('');
			setResourceDescription('');
			setResourceUrl('');
			await refreshPath();
		} catch (e: any) {
			setError(e?.error?.message || 'Failed to add resource');
		} finally {
			setIsAddingResource(false);
		}
	}

	const nodes: Node[] = useMemo(() => {
		const laneY = 120;
		const colX = 260;

		return nodesRaw.map((n, idx) => {
			const isPodcast = n.type === 'podcast';
			const isFoundationLearning =
				n.layer === 'foundations' &&
				(n.type === 'skill' || n.type === 'concept' || n.type === 'resource');
			const difficulty = String(n.generatorMeta?.difficulty || '');
			const x = isPodcast ? 0 : (layerIndex(n.layer) + 1) * colX;
			const y = isPodcast ? 0 : (idx % 8) * laneY;

			const status = progressMap[n.id] || 'not_started';

			const border = isPodcast
				? 'border-indigo-400'
				: isFoundationLearning && difficulty === 'advanced'
				? 'border-fuchsia-400'
				: isFoundationLearning && difficulty === 'intermediate'
				? 'border-sky-400'
				: isFoundationLearning && difficulty === 'beginner'
				? 'border-emerald-300'
				: status === 'completed'
				? 'border-emerald-400'
				: status === 'in_progress'
				? 'border-amber-400'
				: 'border-slate-200';

			return {
				id: n.id,
				position: { x, y },
				draggable: !isPodcast,
				data: {
					label: (
						<div
							className={`rounded-lg border ${border} bg-white px-3 py-2 shadow-sm`}
						>
							<div className="text-sm font-semibold">
								{isPodcast ? 'Path Entry Podcast' : n.title}
							</div>
							<div className="text-xs text-slate-600">
								{n.type} · {n.layer} · {status}
								{isFoundationLearning && difficulty ? (
									<span className="ml-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium uppercase">
										{difficulty}
									</span>
								) : null}
							</div>
						</div>
					),
				},
			};
		});
	}, [nodesRaw, progressMap]);

	const edges: Edge[] = useMemo(() => {
		return edgesRaw.map((e) => ({
			id: e.id,
			source: e.sourceNodeId,
			target: e.targetNodeId,
			animated: e.relationType === 'prerequisite_of',
			style: {
				stroke: e.relationType === 'related_to' ? '#94a3b8' : '#0f172a',
			},
		}));
	}, [edgesRaw]);

	const selected = useMemo(
		() => nodesRaw.find((n) => n.id === selectedId) || null,
		[nodesRaw, selectedId]
	);

	const selectedStatus = selected
		? progressMap[selected.id] || 'not_started'
		: 'not_started';

	async function updateStatus(
		status: 'not_started' | 'in_progress' | 'completed'
	) {
		if (!selected) return;
		try {
			await api.setProgress(selected.id, status);
			setProgressMap((prev) => ({ ...prev, [selected.id]: status }));
		} catch (e: any) {
			setError(e?.error?.message || 'Failed to update status');
		}
	}

	if (!pathVersionId)
		return <div className="card">Missing path version id</div>;

	return (
		<div>
			<div className="flex items-start justify-between gap-4">
				<div>
					<h1 className="text-2xl font-semibold">Graph View</h1>
					<div className="muted">{pathTitle}</div>
				</div>
				<div className="flex gap-2">
					<Link className="btn-secondary" to="/dashboard">
						Back
					</Link>
				</div>
			</div>

			{error ? (
				<div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
					{error}
				</div>
			) : null}

			<div className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px]">
				<div className="card" style={{ height: 620 }}>
					<ReactFlow
						nodes={nodes}
						edges={edges}
						fitView
						onNodeClick={(_e, n) => setSelectedId(String(n.id))}
					>
						<Background />
						<Controls />
					</ReactFlow>
					<div className="muted mt-2">
						Podcast entry node is pinned as the path entry point.
					</div>
				</div>

				<div className="card">
					<h2 className="text-lg font-semibold">Node Details</h2>
					{!selected ? (
						<div className="muted mt-2">Click a node in the graph.</div>
					) : null}
					{selected ? (
						<div className="mt-2 space-y-3">
							<div>
								<div className="font-medium">{selected.title}</div>
								<div className="muted">
									{selected.type} · {selected.layer} · {selected.estMinutes} min
								</div>
							</div>
							<div className="text-sm">
								<div className="font-medium">Status</div>
								<div className="muted">{selectedStatus}</div>
							</div>
							<div className="text-sm">{selected.description}</div>
							{selected.externalLink ? (
								<a
									className="text-sm underline"
									href={selected.externalLink}
									target="_blank"
									rel="noreferrer"
								>
									Open link
								</a>
							) : null}
							{selected.type === 'podcast' ? (
								<div className="text-sm">
									<div className="font-medium">Why this episode</div>
									<div className="muted">
										{String(selected.generatorMeta?.whyThisEpisode || '') ||
											'Use this episode as an orientation before you begin the path.'}
									</div>
									<div className="muted mt-1">
										Theme: {String(selected.generatorMeta?.theme || 'n/a')}
										{selected.generatorMeta?.isFallback
											? ' (fallback link)'
											: ''}
									</div>
								</div>
							) : null}
							<div className="text-sm">
								<div className="font-medium">Completion criteria</div>
								<div className="muted">{selected.completionCriteria}</div>
							</div>

							<div className="flex flex-wrap gap-2">
								<button
									className="btn-secondary"
									onClick={() => updateStatus('not_started')}
								>
									Not started
								</button>
								<button
									className="btn-secondary"
									onClick={() => updateStatus('in_progress')}
								>
									In progress
								</button>
								<button
									className="btn"
									onClick={() => updateStatus('completed')}
								>
									Completed
								</button>
							</div>

							{selected.type !== 'podcast' ? (
								<div className="muted">Add evidence in the Evidence Vault.</div>
							) : (
								<div className="muted">
									Podcast nodes are auto-completed and do not require proof.
								</div>
							)}
						</div>
					) : null}

					<div className="mt-6 border-t border-slate-200 pt-4">
						<h3 className="text-base font-semibold">Add Resource</h3>
						<div className="muted mt-1">
							Adds a custom resource node to this path.
							{selectedId
								? ' It will be linked as a prerequisite from the selected node.'
								: ''}
						</div>
						<div className="mt-3 space-y-3">
							<div>
								<label className="label">Title</label>
								<input
									className="input"
									value={resourceTitle}
									onChange={(e) => setResourceTitle(e.target.value)}
								/>
							</div>
							<div>
								<label className="label">Description</label>
								<textarea
									className="input"
									rows={3}
									value={resourceDescription}
									onChange={(e) => setResourceDescription(e.target.value)}
								/>
							</div>
							<div>
								<label className="label">URL</label>
								<input
									className="input"
									value={resourceUrl}
									onChange={(e) => setResourceUrl(e.target.value)}
									placeholder="https://..."
								/>
							</div>
							<div>
								<label className="label">Layer</label>
								<select
									className="input"
									value={resourceLayer}
									onChange={(e) => setResourceLayer(e.target.value as any)}
								>
									<option value="foundations">Foundations</option>
									<option value="core">Core</option>
									<option value="applied">Applied</option>
									<option value="advanced">Advanced</option>
								</select>
							</div>
							<button
								className="btn"
								onClick={addResource}
								disabled={
									isAddingResource ||
									!resourceTitle.trim() ||
									!resourceDescription.trim() ||
									!resourceUrl.trim()
								}
							>
								{isAddingResource ? 'Adding…' : 'Add resource'}
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
