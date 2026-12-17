import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

import { RouterProvider } from "react-router";
import router from "./routes/Routes.jsx";
import AuthProvider from "./Providers/AuthProvider.jsx";
import { HelmetProvider } from "react-helmet-async";
import { DesignSystemProvider } from "./context/DesignSystemContext.jsx";

// 1. Import TanStack Query components
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// 2. Create the query client instance
const queryClient = new QueryClient();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <HelmetProvider>
      <DesignSystemProvider>
        <AuthProvider>
          {/* 3. Wrap everything with the QueryClientProvider */}
          <QueryClientProvider client={queryClient}>
            <Suspense fallback={<p role="status" className="p-12 text-center">Loading page...</p>}>
              <RouterProvider router={router} />
            </Suspense>
          </QueryClientProvider>
        </AuthProvider>
      </DesignSystemProvider>
    </HelmetProvider>
  </StrictMode>
);
