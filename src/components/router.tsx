import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import RetainedVideoWorkspace from "./retained_video_workspace";
import WorkspaceLoading from "./workspace_loading";

const AnnualPage = lazy(() => import("../page/annual"));
const AttendancePage = lazy(() => import("../page/attendance"));
const CanvasAgentPage = lazy(() => import("../page/agent"));
const AssignmentsPage = lazy(() => import("../page/assignments"));
const CalendarPage = lazy(() => import("../page/calendar"));
const TodoPage = lazy(() => import("../page/todo"));
const WebSearchPage = lazy(() => import("../page/web_search"));
const DebugPage = lazy(() => import("../page/debug"));
const DiscussionsPage = lazy(() => import("../page/discussions"));
const FilesPage = lazy(() => import("../page/files"));
const GradePage = lazy(() => import("../page/grades"));
const QRCodePage = lazy(() => import("../page/qrcode"));
const RelationshipPage = lazy(() => import("../page/relationship"));
const SettingsPage = lazy(() => import("../page/settings"));
const SubmissionsPage = lazy(() => import("../page/submissions"));
const SyllabusPage = lazy(() => import("../page/syllabus"));
const UsersPage = lazy(() => import("../page/users"));
const VideoPage = lazy(() => import("../page/video"));
const SubtitleArchivePage = lazy(() => import("../page/subtitle_archive"));
const HomePage = lazy(() => import("../page/home"));
const GuidePage = lazy(() => import("../page/guide"));

// 路由配置对象
const routesConfig = [
    { path: "/home", element: <HomePage /> },
    { path: "/guide", element: <GuidePage /> },
    { path: "/agent", element: <CanvasAgentPage /> },
    { path: "/attendance", element: <AttendancePage /> },
    { path: "/annual", element: <AnnualPage /> },
    { path: "/assignments", element: <AssignmentsPage /> },
    { path: "/calendar", element: <CalendarPage /> },
    { path: "/timetable", element: <Navigate to="/calendar" replace /> },
    { path: "/todo", element: <TodoPage /> },
    { path: "/web-search", element: <WebSearchPage /> },
    { path: "/debug", element: <DebugPage /> },
    { path: "/discussions", element: <DiscussionsPage /> },
    { path: "/files", element: <FilesPage /> },
    { path: "/downloads", element: <Navigate to="/settings?section=storage" replace /> },
    { path: "/grades", element: <GradePage /> },
    { path: "/qrcode", element: <QRCodePage /> },
    { path: "/relationship", element: <RelationshipPage /> },
    { path: "/settings", element: <SettingsPage /> },
    { path: "/submissions", element: <SubmissionsPage /> },
    { path: "/syllabus", element: <SyllabusPage /> },
    { path: "/users", element: <UsersPage /> },
    { path: "/video", element: null },
    { path: "/subtitle-archive", element: <SubtitleArchivePage /> },
];

export default function AppRouter() {
    return (
        <BrowserRouter>
            <RetainedVideoWorkspace>{(active) => <VideoPage active={active} />}</RetainedVideoWorkspace>
            <Suspense fallback={<WorkspaceLoading />}>
                <Routes>
                    <Route index element={<Navigate to="/home" />} />
                    {routesConfig.map((route, index) => (
                        <Route key={index} path={route.path} element={route.element} />
                    ))}
                    <Route path="*" element={<Navigate to="/" />} />
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}
