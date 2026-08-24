import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { FollowButton } from './FollowButton';

const TARGET = '11111111-1111-1111-1111-111111111111';

function mockFetch(impl: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal('fetch', fn);
  return fn;
}

function ok(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function err(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('FollowButton', () => {
  beforeEach(() => {
    vi.useRealTimers();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders "Seguir" when initialFollowing=false', () => {
    render(<FollowButton targetProfileId={TARGET} initialFollowing={false} />);
    const btn = screen.getByRole('button');
    expect(btn).toHaveTextContent('Seguir');
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    expect(btn).toHaveAttribute('aria-label', 'Seguir');
  });

  it('renders "Seguindo" when initialFollowing=true', () => {
    render(<FollowButton targetProfileId={TARGET} initialFollowing={true} />);
    const btn = screen.getByRole('button');
    expect(btn).toHaveTextContent('Seguindo');
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(btn).toHaveAttribute('aria-label', 'Deixar de seguir');
  });

  it('toggles state optimistically and posts to /api/catalog/follows', async () => {
    const fetchMock = mockFetch(async () => ok({ now_following: true }));
    const onChange = vi.fn();
    render(
      <FollowButton
        targetProfileId={TARGET}
        initialFollowing={false}
        onChange={onChange}
      />
    );
    const btn = screen.getByRole('button');
    await act(async () => {
      btn.click();
    });
    expect(btn).toHaveTextContent('Seguindo');
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/catalog/follows');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ target_profile_id: TARGET });
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('reverts state on API error', async () => {
    mockFetch(async () => err(500, { error: 'unknown' }));
    render(<FollowButton targetProfileId={TARGET} initialFollowing={false} />);
    const btn = screen.getByRole('button');
    await act(async () => {
      btn.click();
    });
    expect(btn).toHaveTextContent('Seguir');
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    expect(btn).toHaveAttribute('data-error', 'unknown');
  });

  it('does not call fetch when disabled', async () => {
    const fetchMock = mockFetch(async () => ok({ now_following: true }));
    render(
      <FollowButton targetProfileId={TARGET} initialFollowing={false} disabled />
    );
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    await act(async () => {
      btn.click();
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('syncs to server-truth when now_following differs from optimistic guess', async () => {
    // Server says we're still following (e.g. another tab unfollowed first)
    mockFetch(async () => ok({ now_following: true }));
    render(<FollowButton targetProfileId={TARGET} initialFollowing={true} />);
    const btn = screen.getByRole('button');
    await act(async () => {
      btn.click();
    });
    // Optimistic flip to "Seguir"; server then re-syncs back to "Seguindo".
    expect(btn).toHaveTextContent('Seguindo');
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });
});
