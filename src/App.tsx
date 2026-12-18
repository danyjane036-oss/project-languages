import { createBrowserRouter, RouterProvider } from "react-router";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import JaHome from "./pages/JaHome";
import JaSection from "./pages/JaSection";
import KanjiDetail from "./pages/KanjiDetail";
import PodcastPage from "./pages/PodcastPage";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

const router = createBrowserRouter(
  [
    {
      element: <Layout />,
      children: [
        { path: "/", element: <Home /> },
        { path: "/ja", element: <JaHome /> },
        { path: "/ja/kanji/:char", element: <KanjiDetail /> },
        { path: "/ja/:level/:section", element: <JaSection /> },
        { path: "/podcast", element: <PodcastPage /> },
        { path: "/settings", element: <Settings /> },
        { path: "*", element: <NotFound /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/" },
);

export default function App() {
  return <RouterProvider router={router} />;
}
