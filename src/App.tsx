import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { ExplainProvider } from './components/Explain.tsx';
import { Layout } from './components/Layout.tsx';
import { AuthProvider, useAuth } from './state/AuthContext.tsx';
import { CatalogProvider } from './state/CatalogContext.tsx';
import { ToastProvider } from './state/ToastContext.tsx';
import { UserDataProvider } from './state/UserDataContext.tsx';
import { Home } from './pages/Home.tsx';
import { Explore } from './pages/Explore.tsx';
import { Categories } from './pages/Categories.tsx';
import { Favorites } from './pages/Favorites.tsx';
import { History } from './pages/History.tsx';
import { Settings } from './pages/Settings.tsx';
import { Thought } from './pages/Thought.tsx';
import { Wallpaper } from './pages/Wallpaper.tsx';
import { Login } from './pages/Login.tsx';
import { NotFound } from './pages/NotFound.tsx';

const Manage = lazy(() => import('./pages/Manage.tsx'));

/** Nothing behind this renders, or loads anyone's data, until there is a signed-in user. */
function RequireSignIn({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return user ? children : <Login />;
}

// Keep in step with scripts/static-routes.mjs, which writes a real page for each path.
export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ToastProvider>
        <AuthProvider>
          <RequireSignIn>
          <UserDataProvider>
            <CatalogProvider>
              <ExplainProvider>
              <Suspense>
                <Routes>
                  <Route element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="explore" element={<Explore />} />
                    <Route path="categories" element={<Categories />} />
                    <Route path="favorites" element={<Favorites />} />
                    <Route path="history" element={<History />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="thought" element={<Thought />} />
                    <Route path="wallpaper" element={<Wallpaper />} />
                    <Route path="manage" element={<Manage />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </Suspense>
              </ExplainProvider>
            </CatalogProvider>
          </UserDataProvider>
          </RequireSignIn>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
