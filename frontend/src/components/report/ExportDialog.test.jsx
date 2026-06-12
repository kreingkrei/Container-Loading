import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ExportDialog from './ExportDialog';

vi.mock('../../api/reports', () => ({
  reportsApi: {
    downloadPdf: vi.fn().mockResolvedValue(undefined),
    downloadExcel: vi.fn().mockResolvedValue(undefined),
  },
}));

import { reportsApi } from '../../api/reports';

describe('ExportDialog', () => {
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders dialog with PDF and Excel options', () => {
    render(<ExportDialog planId="plan-1" shipmentName="Test Shipment" onClose={onClose} />);
    expect(screen.getByText('Export Report')).toBeInTheDocument();
    expect(screen.getByText('PDF Report')).toBeInTheDocument();
    expect(screen.getByText('Excel Workbook')).toBeInTheDocument();
  });

  it('shows shipment name in header', () => {
    render(<ExportDialog planId="plan-1" shipmentName="My Shipment" onClose={onClose} />);
    expect(screen.getByText('My Shipment')).toBeInTheDocument();
  });

  it('calls onClose when X button clicked', async () => {
    const user = userEvent.setup();
    render(<ExportDialog planId="plan-1" shipmentName="S" onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: '' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls reportsApi.downloadPdf when PDF button clicked', async () => {
    const user = userEvent.setup();
    render(<ExportDialog planId="plan-1" shipmentName="Test" onClose={onClose} />);
    await user.click(screen.getByText('PDF Report').closest('button'));
    await waitFor(() => expect(reportsApi.downloadPdf).toHaveBeenCalledWith('plan-1', expect.stringContaining('.pdf')));
  });

  it('calls reportsApi.downloadExcel when Excel button clicked', async () => {
    const user = userEvent.setup();
    render(<ExportDialog planId="plan-1" shipmentName="Test" onClose={onClose} />);
    await user.click(screen.getByText('Excel Workbook').closest('button'));
    await waitFor(() => expect(reportsApi.downloadExcel).toHaveBeenCalledWith('plan-1', expect.stringContaining('.xlsx')));
  });

  it('shows error message when PDF download fails', async () => {
    reportsApi.downloadPdf.mockRejectedValueOnce(new Error('Network error'));
    const user = userEvent.setup();
    render(<ExportDialog planId="plan-1" shipmentName="Test" onClose={onClose} />);
    await user.click(screen.getByText('PDF Report').closest('button'));
    await waitFor(() => expect(screen.getByText(/pdf generation failed/i)).toBeInTheDocument());
  });

  it('shows error message when Excel download fails', async () => {
    reportsApi.downloadExcel.mockRejectedValueOnce(new Error('Server error'));
    const user = userEvent.setup();
    render(<ExportDialog planId="plan-1" shipmentName="Test" onClose={onClose} />);
    await user.click(screen.getByText('Excel Workbook').closest('button'));
    await waitFor(() => expect(screen.getByText(/excel generation failed/i)).toBeInTheDocument());
  });

  it('sanitizes shipment name with spaces in filename', async () => {
    const user = userEvent.setup();
    render(<ExportDialog planId="plan-1" shipmentName="My Test Shipment" onClose={onClose} />);
    await user.click(screen.getByText('PDF Report').closest('button'));
    await waitFor(() =>
      expect(reportsApi.downloadPdf).toHaveBeenCalledWith('plan-1', 'report-My-Test-Shipment.pdf')
    );
  });
});
