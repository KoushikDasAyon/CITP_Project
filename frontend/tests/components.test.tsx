// Presentation layer: two small components rendered in a fake browser (jsdom).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Pager } from '../src/components/Pager';
import { initials } from '../src/components/PersonPhoto';
import { TitleList } from '../src/components/TitleList';

afterEach(cleanup);

describe('Pager', () => {
  it('is hidden when there is only one page', () => {
    const { container } = render(<Pager page={1} hasPrev={false} hasNext={false} onChange={() => {}} />);
    expect(container.innerHTML).toBe('');
  });

  it('asks for the next page when Next is clicked', () => {
    const onChange = vi.fn();
    render(<Pager page={2} hasPrev hasNext onChange={onChange} />);
    fireEvent.click(screen.getAllByText('Next')[0]);
    expect(onChange).toHaveBeenCalledWith(3);
    fireEvent.click(screen.getAllByText('Previous')[0]);
    expect(onChange).toHaveBeenCalledWith(1);
  });
});

describe('TitleList', () => {
  it('links every title to its own route', () => {
    render(
      <MemoryRouter>
        <TitleList titles={[{ id: 'tt0111161', title: 'The Shawshank Redemption', yearText: '1994', ratingText: '9.3' }]} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link')).toHaveProperty('href', expect.stringMatching(/\/titles\/tt0111161$/));
    expect(screen.getByText('9.3')).toBeTruthy();
  });
});

describe('PersonPhoto placeholder', () => {
  it('uses the initials', () => {
    expect(initials('Tom Hanks')).toBe('TH');
    expect(initials('Cher')).toBe('C');
  });
});
