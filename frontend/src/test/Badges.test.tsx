import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PriorityBadge, StatusBadge } from '../components/common/Badges';

describe('StatusBadge and PriorityBadge', () => {
  it('renders human-readable complaint status labels', () => {
    render(
      <div>
        <StatusBadge status="OPEN" />
        <StatusBadge status="IN_PROGRESS" />
        <StatusBadge status="RESOLVED" />
        <StatusBadge status="REOPENED" />
      </div>
    );

    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Resolved')).toBeInTheDocument();
    expect(screen.getByText('Reopened')).toBeInTheDocument();
  });

  it('renders priority labels', () => {
    render(
      <div>
        <PriorityBadge priority="LOW" />
        <PriorityBadge priority="URGENT" />
      </div>
    );

    expect(screen.getByText('Low')).toBeInTheDocument();
    expect(screen.getByText('Urgent')).toBeInTheDocument();
  });
});
