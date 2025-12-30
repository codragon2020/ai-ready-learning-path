import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuthStore } from '../state/authStore';

export default function EvidenceVaultPage() {
	const navigate = useNavigate();
	const { setUserId } = useAuthStore();

	const [artifacts, setArtifacts] = useState<any[]>([]);
	const [error, setError] = useState<string | null>(null);

	const [nodeId, setNodeId] = useState('');
	const [kind, setKind] = useState<'link' | 'note'>('link');
	const [url, setUrl] = useState('');
	const [noteText, setNoteText] = useState('');

	useEffect(() => {
		api
			.me()
			.then((r) => setUserId(r.userId))
			.catch(() => navigate('/login'));
	}, [navigate, setUserId]);

	async function load() {
		setError(null);
		try {
			const r = await api.listArtifacts();
			setArtifacts(r.artifacts);
		} catch (e: any) {
			setError(e?.error?.message || 'Failed to load artifacts');
		}
	}

	useEffect(() => {
		load();
	}, []);

	const grouped = useMemo(() => {
		const m = new Map<string, any[]>();
		for (const a of artifacts) {
			const key = a.nodeId;
			const list = m.get(key) || [];
			list.push(a);
			m.set(key, list);
		}
		return Array.from(m.entries());
	}, [artifacts]);

	async function add() {
		setError(null);
		try {
			await api.createArtifact({
				nodeId,
				kind,
				url: kind === 'link' ? url : undefined,
				noteText: kind === 'note' ? noteText : undefined,
			});
			setNodeId('');
			setUrl('');
			setNoteText('');
			await load();
		} catch (e: any) {
			setError(e?.error?.message || 'Failed to add artifact');
		}
	}

	return (
		<div>
			<h1 className="text-2xl font-semibold">Evidence Vault</h1>
			<p className="muted mt-1">
				Artifacts grouped by node. Podcast nodes are excluded by the API.
			</p>

			{error ? (
				<div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
					{error}
				</div>
			) : null}

			<div className="mt-4 grid gap-4 lg:grid-cols-2">
				<div className="card">
					<h2 className="text-lg font-semibold">Add Artifact</h2>
					<div className="mt-3 space-y-3">
						<div>
							<label className="label">Node ID</label>
							<input
								className="input"
								value={nodeId}
								onChange={(e) => setNodeId(e.target.value)}
								placeholder="Paste node id from Graph View"
							/>
						</div>
						<div>
							<label className="label">Kind</label>
							<select
								className="input"
								value={kind}
								onChange={(e) => setKind(e.target.value as any)}
							>
								<option value="link">Link</option>
								<option value="note">Note</option>
							</select>
						</div>
						{kind === 'link' ? (
							<div>
								<label className="label">URL</label>
								<input
									className="input"
									value={url}
									onChange={(e) => setUrl(e.target.value)}
								/>
							</div>
						) : (
							<div>
								<label className="label">Note</label>
								<textarea
									className="input"
									rows={4}
									value={noteText}
									onChange={(e) => setNoteText(e.target.value)}
								/>
							</div>
						)}

						<button
							className="btn"
							onClick={add}
							disabled={!nodeId || (kind === 'link' ? !url : !noteText)}
						>
							Add
						</button>
					</div>
				</div>

				<div className="card">
					<h2 className="text-lg font-semibold">Artifacts</h2>
					<div className="mt-3 space-y-4">
						{grouped.length === 0 ? (
							<div className="muted">No artifacts yet.</div>
						) : null}
						{grouped.map(([nid, list]) => (
							<div key={nid} className="rounded-lg border border-slate-200 p-3">
								<div className="font-medium">Node {nid}</div>
								<ul className="mt-2 list-disc pl-5 text-sm">
									{list.map((a) => (
										<li key={a.id}>
											{a.kind === 'link' ? (
												<a
													className="underline"
													href={a.url}
													target="_blank"
													rel="noreferrer"
												>
													{a.url}
												</a>
											) : (
												<span>{a.noteText}</span>
											)}
										</li>
									))}
								</ul>
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
}
