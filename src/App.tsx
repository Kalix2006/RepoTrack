import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { HomeRedirect, RequireAdjudicator, RequireAdmin, RequireStudent } from './components/RouteGuards';
import { AdjudicatorOverview } from './pages/adjudicator/AdjudicatorOverview';
import { ActivityPage } from './pages/admin/ActivityPage';
import { AdminOverview } from './pages/admin/AdminOverview';
import { ReportsPage } from './pages/admin/ReportsPage';
import { SubmissionsPage } from './pages/admin/SubmissionsPage';
import { TeamDetailPage } from './pages/admin/TeamDetailPage';
import { AdjudicatorsPage } from './pages/admin/AdjudicatorsPage';
import { TeamsPage } from './pages/admin/TeamsPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { StudentOverview } from './pages/student/StudentOverview';
import { StudentSubmitPage } from './pages/student/StudentSubmitPage';
import { StudentTeamPage } from './pages/student/StudentTeamPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />

        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AppShell />}>
            <Route index element={<AdminOverview />} />
            <Route path="teams" element={<TeamsPage />} />
            <Route path="adjudicators" element={<AdjudicatorsPage />} />
            <Route path="teams/:teamId" element={<TeamDetailPage />} />
            <Route path="submissions" element={<SubmissionsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="activity" element={<ActivityPage />} />
          </Route>
        </Route>

        <Route element={<RequireAdjudicator />}>
          <Route path="/adjudicator" element={<AppShell />}>
            <Route index element={<AdjudicatorOverview />} />
          </Route>
        </Route>

        <Route element={<RequireStudent />}>
          <Route path="/app" element={<AppShell />}>
            <Route index element={<StudentOverview />} />
            <Route path="team" element={<StudentTeamPage />} />
            <Route path="submit" element={<StudentSubmitPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
