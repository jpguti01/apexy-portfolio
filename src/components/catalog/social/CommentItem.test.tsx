import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { CommentItem, type CommentItemData } from './CommentItem';

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => {

    return <img {...props} />;
  },
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...rest
  }: React.PropsWithChildren<{ href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const VIEWER = '00000000-0000-0000-0000-0000000000aa';
const AUTHOR = '00000000-0000-0000-0000-0000000000bb';
const OTHER = '00000000-0000-0000-0000-0000000000cc';

function makeComment(overrides: Partial<CommentItemData> = {}): CommentItemData {
  return {
    id: 'c1',
    body: 'Comentário de teste',
    hidden_at: null,
    created_at: new Date(Date.now() - 5 * 60_000).toISOString(),
    parent_comment_id: null,
    author: {
      profile_id: AUTHOR,
      handle: 'jpguti',
      name: 'João',
      avatar_url: null,
    },
    ...overrides,
  };
}

function mockFetch(
  impl: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
) {
  const fn = vi.fn(impl);
  vi.stubGlobal('fetch', fn);
  return fn;
}

describe('CommentItem', () => {
  beforeEach(() => vi.useRealTimers());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders body, handle, and a relative timestamp', () => {
    render(
      <CommentItem
        comment={makeComment()}
        viewerProfileId={null}
        isContentCreator={false}
      />
    );
    expect(screen.getByText('Comentário de teste')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '@jpguti' })).toHaveAttribute(
      'href',
      '/@jpguti'
    );
    // Created 5min ago → "5m"
    expect(screen.getByText(/^[1-9]m$/)).toBeInTheDocument();
  });

  it('shows "Excluir" only when viewer is the author', () => {
    const { rerender } = render(
      <CommentItem
        comment={makeComment()}
        viewerProfileId={OTHER}
        isContentCreator={false}
      />
    );
    expect(screen.queryByRole('button', { name: 'Excluir comentário' })).toBeNull();

    rerender(
      <CommentItem
        comment={makeComment()}
        viewerProfileId={AUTHOR}
        isContentCreator={false}
      />
    );
    expect(
      screen.getByRole('button', { name: 'Excluir comentário' })
    ).toBeInTheDocument();
  });

  it('shows "Ocultar" only when viewer is content creator and not author', () => {
    const { rerender } = render(
      <CommentItem
        comment={makeComment()}
        viewerProfileId={VIEWER}
        isContentCreator={false}
      />
    );
    expect(screen.queryByRole('button', { name: 'Ocultar comentário' })).toBeNull();

    rerender(
      <CommentItem
        comment={makeComment()}
        viewerProfileId={VIEWER}
        isContentCreator={true}
      />
    );
    expect(
      screen.getByRole('button', { name: 'Ocultar comentário' })
    ).toBeInTheDocument();

    // Creator is themselves the author → "Ocultar" should not appear (use Excluir).
    rerender(
      <CommentItem
        comment={makeComment({ author: { ...makeComment().author, profile_id: VIEWER } })}
        viewerProfileId={VIEWER}
        isContentCreator={true}
      />
    );
    expect(screen.queryByRole('button', { name: 'Ocultar comentário' })).toBeNull();
  });

  it('renders muted "oculto" badge when hidden_at is set', () => {
    render(
      <CommentItem
        comment={makeComment({ hidden_at: new Date().toISOString() })}
        viewerProfileId={VIEWER}
        isContentCreator={true}
      />
    );
    expect(screen.getByText(/oculto/i)).toBeInTheDocument();
    // Once hidden, "Ocultar" CTA shouldn't be offered again.
    expect(screen.queryByRole('button', { name: 'Ocultar comentário' })).toBeNull();
  });

  it('calls DELETE /api/catalog/comments with id query when own author clicks Excluir', async () => {
    const fetchMock = mockFetch(
      async (_input, _init) =>
        new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } })
    );
    const onDeleted = vi.fn();
    render(
      <CommentItem
        comment={makeComment()}
        viewerProfileId={AUTHOR}
        isContentCreator={false}
        onDeleted={onDeleted}
      />
    );
    const btn = screen.getByRole('button', { name: 'Excluir comentário' });
    await act(async () => {
      btn.click();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/api/catalog/comments?id=c1');
    expect(init?.method).toBe('DELETE');
    expect(onDeleted).toHaveBeenCalledWith('c1');
  });

  it('calls POST /api/catalog/comments/hide when creator clicks Ocultar', async () => {
    const fetchMock = mockFetch(
      async (_input, _init) =>
        new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } })
    );
    const onHidden = vi.fn();
    render(
      <CommentItem
        comment={makeComment()}
        viewerProfileId={VIEWER}
        isContentCreator={true}
        onHidden={onHidden}
      />
    );
    const btn = screen.getByRole('button', { name: 'Ocultar comentário' });
    await act(async () => {
      btn.click();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('/api/catalog/comments/hide');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ comment_id: 'c1' });
    expect(onHidden).toHaveBeenCalledWith('c1');
  });
});
