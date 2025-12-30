import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Goal, type PathVersion } from '../lib/api';
import { useAuthStore } from '../state/authStore';

export default function GoalPage() {
	const { goalId } = useParams();
	const navigate = useNavigate();
	const { userId, setUserId } = useAuthStore();

	const [goal, setGoal] = useState<Goal | null>(null);
	const [versions, setVersions] = useState<PathVersion[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [generating, setGenerating] = useState(false);

	useEffect(() => {
		api
			.me()
			.then((r) => setUserId(r.userId))
			.catch(() => {
				setUserId(null);
				navigate('/login');
			});
	}, [navigate, setUserId]);

	useEffect(() => {
		if (!userId || !goalId) return;

		api
			.getGoal(goalId)
			.then((r) => setGoal(r.goal))
			.catch((e: any) => setError(e?.error?.message || 'Failed to load goal'));

		api
			.listGoalPaths(goalId)
			.then((r) => setVersions(r.versions))
			.catch(() => {
				// no paths yet
			});
	}, [goalId, userId]);

	async function generate() {
		if (!goalId) return;
		setGenerating(true);
		setError(null);
		try {
			const r = await api.generatePath(goalId);
			const refreshed = await api.listGoalPaths(goalId);
			setVersions(refreshed.versions);
			navigate(`/paths/${r.pathVersionId}/graph`);
		} catch (e: any) {
			setError(e?.error?.message || 'Failed to generate path');
		} finally {
			setGenerating(false);
		}
	}

	if (!goalId) return <div className="card">Missing goal id</div>;

	return (
		<div>
			<div className="flex items-start justify-between gap-4">
				<div>
					<h1 className="text-2xl font-semibold">Goal</h1>
					<div className="muted">
						Generate versioned learning paths for this goal.
					</div>
				</div>
				<Link className="btn-secondary" to="/dashboard">
					Back
				</Link>
			</div>

			{error ? (
				<div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
					{error}
				</div>
			) : null}

			<div className="mt-4 grid gap-4 lg:grid-cols-2">
				<div className="card">
					<h2 className="text-lg font-semibold">Details</h2>
					{!goal ? <div className="muted mt-2">Loading…</div> : null}
					{goal ? (
						<div className="mt-2 space-y-2">
							<div className="font-medium">{goal.title}</div>
							<div className="muted">{goal.description}</div>
							<button
								className="btn mt-2"
								onClick={generate}
								disabled={generating}
							>
								{generating ? 'Generating…' : 'Generate Path'}
							</button>
						</div>
					) : null}
				</div>

				<div className="card">
					<h2 className="text-lg font-semibold">Path Versions</h2>
					<div className="mt-3 space-y-2">
						{versions.length === 0 ? (
							<div className="muted">No paths yet. Click “Generate Path”.</div>
						) : null}
						{versions.map((v) => (
							<Link
								key={v.id}
								to={`/paths/${v.id}/graph`}
								className="block rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
							>
								<div className="font-medium">Version {v.version}</div>
								<div className="muted">
									Created: {new Date(v.createdAt).toLocaleString()}
								</div>
							</Link>
						))}
					</div>
				</div>
			</div>
		</div>
	);
}
