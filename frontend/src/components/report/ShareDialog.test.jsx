import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ShareDialog from './ShareDialog';

vi.mock('../../api/reports', () => ({
  reportsApi: {
    listShares: vi.fn().mockResolvedValue({ data: [] }),
    createShare: vi.fn().mockResolvedValue({
      data: { id: 'share-1', token: 'abc123token', expiresAt: new Date(Date.now() + 86400000 * 5).toISOString() },
    }),
    revokeShare: vi.fn().mockResolvedValue({}),
  },
}));

const mockShare = {
  id: 'share-1',
  token: 'abc123token',
  expiresAt: new Date(Date.now() + 86400000 * 5).toISOString(),
};

import { reportsApi } from '../../api/reports';

// jsdom doesn't implement clipboard — stub it
Object.assign(navigator, {
  clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
});

describe('ShareDialog', () => {
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    reportsApi.listShares.mockResolvedValue({ data: [] });
    reportsApi.createShare.mockResolvedValue({ data: mockShare });
    reportsApi.revokeShare.mockResolvedValue({});
  });

  it('renders dialog header', async () => {
    render(<ShareDialog planId="plan-1" onClose={onClose} />);
    expect(screen.getByText('Share Report')).toBeInTheDocument();
  });

  it('shows create link button', async () => {
    render(<ShareDialog planId="plan-1" onClose={onClose} />);
    expect(screen.getByText('Create New Share Link')).toBeInTheDocument();
  });

  it('calls onClose when X clicked', async () => {
    const user = userEvent.setup();
    render(<ShareDialog planId="plan-1" onClose={onClose} />);
    const closeBtn = screen.getByRole('button', { name: '' });
    await user.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('loads existing shares on mount', async () => {
    reportsApi.listShares.mockResolvedValue({ data: [mockShare] });
    render(<ShareDialog planId="plan-1" onClose={onClose} />);
    await waitFor(() => expect(reportsApi.listShares).toHaveBeenCalledWith('plan-1'));
  });

  it('creates a share link when button clicked', async () => {
    const user = userEvent.setup();
    render(<ShareDialog planId="plan-1" onClose={onClose} />);
    await user.click(screen.getByText('Create New Share Link'));
    await waitFor(() => expect(reportsApi.createShare).toHaveBeenCalledWith('plan-1'));
  });

  it('shows new share in list after creation', async () => {
    const user = userEvent.setup();
    render(<ShareDialog planId="plan-1" onClose={onClose} />);
    await user.click(screen.getByText('Create New Share Link'));
    await waitFor(() => expect(screen.getByText(/abc123token/)).toBeInTheDocument());
  });

  it('shows error when create fails', async () => {
    reportsApi.createShare.mockRejectedValueOnce(new Error('Server error'));
    const user = userEvent.setup();
    render(<ShareDialog planId="plan-1" onClose={onClose} />);
    await user.click(screen.getByText('Create New Share Link'));
    await waitFor(() => expect(screen.getByText(/failed to create share link/i)).toBeInTheDocument());
  });

  it('shows "Active Links" section when shares exist', async () => {
    reportsApi.listShares.mockResolvedValue({ data: [mockShare] });
    render(<ShareDialog planId="plan-1" onClose={onClose} />);
    await waitFor(() => expect(screen.getByText('Active Links')).toBeInTheDocument());
  });

  it('removes share from list after revoke', async () => {
    reportsApi.listShares.mockResolvedValue({ data: [mockShare] });
    const user = userEvent.setup();
    render(<ShareDialog planId="plan-1" onClose={onClose} />);
    await waitFor(() => screen.getByTitle('Revoke'));
    await user.click(screen.getByTitle('Revoke'));
    await waitFor(() => expect(reportsApi.revokeShare).toHaveBeenCalledWith('share-1'));
    await waitFor(() => expect(screen.queryByText(/abc123token/)).not.toBeInTheDocument());
  });
});
