import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

// Mock the LoadingSpinner used when !initialized || loading
vi.mock('../ui/LoadingSpinner', () => ({
  PageLoader: () => <div data-testid="page-loader" />,
}));

function makeAuthStore({ user = null, loading = false, initialized = true, initialize = vi.fn() } = {}) {
  return { user, loading, initialized, initialize };
}

let authStoreMock = makeAuthStore();

vi.mock('../../store/authStore', () => ({
  useAuthStore: () => authStoreMock,
}));

function renderRoute(child = <div>Protected Content</div>) {
  return render(
    <MemoryRouter initialEntries={['/protected']}>
      <Routes>
        <Route
          path="/protected"
          element={<ProtectedRoute>{child}</ProtectedRoute>}
        />
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  it('renders children when user is authenticated', () => {
    authStoreMock = makeAuthStore({ user: { id: '1', email: 'u@u.com' }, initialized: true });
    renderRoute();
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('redirects to /login when user is null', () => {
    authStoreMock = makeAuthStore({ user: null, initialized: true });
    renderRoute();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('shows PageLoader while not yet initialized', () => {
    authStoreMock = makeAuthStore({ user: null, loading: false, initialized: false });
    renderRoute();
    expect(screen.getByTestId('page-loader')).toBeInTheDocument();
  });

  it('shows PageLoader while loading', () => {
    authStoreMock = makeAuthStore({ user: null, loading: true, initialized: true });
    renderRoute();
    expect(screen.getByTestId('page-loader')).toBeInTheDocument();
  });

  it('calls initialize when not yet initialized', () => {
    const initialize = vi.fn();
    authStoreMock = makeAuthStore({ user: null, initialized: false, initialize });
    renderRoute();
    expect(initialize).toHaveBeenCalled();
  });

  it('does not call initialize when already initialized', () => {
    const initialize = vi.fn();
    authStoreMock = makeAuthStore({ user: { id: '1' }, initialized: true, initialize });
    renderRoute();
    expect(initialize).not.toHaveBeenCalled();
  });
});
