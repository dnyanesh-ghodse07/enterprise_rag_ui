import { createBrowserRouter, Navigate } from "react-router";
import { RouterProvider } from "react-router/dom";
import { ThemeProvider } from "./context/ThemeContext";

import DocumentsPage from "./pages/DocumentsPage";
import DocumentDetailPage from "./pages/DocumentDetailPage";
import CollectionDetailPage from "./pages/CollectionDetailPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ChatPage from "./pages/ChatPage";
import TeamPage from "./pages/TeamPage";
import AcceptInvitePage from "./pages/AcceptInvitePage";
import AppLayout from "./layout/app-layout";

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/chat/conversations" replace />
      },
      {
        path: "/chat",
        element: <ChatPage />,
      },
      {
        path: "/chat/conversations",
        element: <ChatPage />,
      },
      {
        path: "/chat/conversations/:id",
        element: <ChatPage />,
      },
      {
        path: "/documents",
        element: <DocumentsPage />,
      },
      {
        path: "/documents/collection/:id",
        element: <CollectionDetailPage />,
      },
      {
        path: "/documents/collections/:id",
        element: <CollectionDetailPage />,
      },
      {
        path: "/documents/:id",
        element: <DocumentDetailPage />,
      },
      {
        path: "/team",
        element: <TeamPage />,
      }
    ]
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />
  },
  {
    path: "/accept-invite",
    element: <AcceptInvitePage />
  },
])

function App() {
  return (
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  );
}

export default App;