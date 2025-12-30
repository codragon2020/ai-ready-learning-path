import { useMemo, useState } from 'react';

export default function SprintPlannerPage() {
	const [timeBudgetMinutes, setTimeBudgetMinutes] = useState(300);

	const guidance = useMemo(() => {
		return [
			'This MVP sprint planner is client-side only.',
			'It is designed to exclude podcast nodes when planning work.',
			'Once we add server endpoints, we will persist sprints and sprint items.',
		];
	}, []);

	return (
		<div>
			<h1 className="text-2xl font-semibold">Sprint Planner</h1>
			<p className="muted mt-1">
				Weekly plan generator (podcast node excluded).
			</p>

			<div className="mt-4 grid gap-4 lg:grid-cols-2">
				<div className="card">
					<h2 className="text-lg font-semibold">Settings</h2>
					<div className="mt-3 space-y-3">
						<div>
							<label className="label">Weekly time budget (minutes)</label>
							<input
								className="input"
								type="number"
								value={timeBudgetMinutes}
								onChange={(e) =>
									setTimeBudgetMinutes(Number(e.target.value) || 0)
								}
							/>
						</div>
						<div className="muted">
							Budget set to {timeBudgetMinutes} minutes/week.
						</div>
					</div>
				</div>

				<div className="card">
					<h2 className="text-lg font-semibold">How to use</h2>
					<ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
						{guidance.map((g) => (
							<li key={g}>{g}</li>
						))}
					</ul>
				</div>
			</div>
		</div>
	);
}
