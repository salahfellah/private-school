import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PaymentBadge, Segmented } from './ui';

describe('PaymentBadge', () => {
  it('renders the French label for a known status', () => {
    render(<PaymentBadge status="UNPAID" />);
    expect(screen.getByText('Impayé')).toBeInTheDocument();
  });

  it('falls back to the OK label for an unknown status', () => {
    render(<PaymentBadge status="???" />);
    expect(screen.getByText('Payé')).toBeInTheDocument();
  });
});

describe('Segmented', () => {
  it('fires onChange with the clicked value', () => {
    const onChange = vi.fn();
    render(
      <Segmented
        value="a"
        onChange={onChange}
        options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]}
      />,
    );
    fireEvent.click(screen.getByText('Beta'));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('marks the active option', () => {
    render(
      <Segmented
        value="b"
        onChange={() => {}}
        options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]}
      />,
    );
    expect(screen.getByText('Beta')).toHaveAttribute('data-on', '1');
    expect(screen.getByText('Alpha')).toHaveAttribute('data-on', '0');
  });
});
