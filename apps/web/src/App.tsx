import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './routes/LoginPage';
import DashboardPage from './routes/DashboardPage';
import GoalPage from './routes/GoalPage';
import GraphPage from './routes/GraphPage';
import EvidenceVaultPage from './routes/EvidenceVaultPage';
import SprintPlannerPage from './routes/SprintPlannerPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/goals/:goalId" element={<GoalPage />} />
        <Route path="/paths/:pathVersionId/graph" element={<GraphPage />} />
        <Route path="/evidence" element={<EvidenceVaultPage />} />
        <Route path="/sprints" element={<SprintPlannerPage />} />
      </Route>
    </Routes>
  );
}
