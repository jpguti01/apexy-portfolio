import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { ContentCommentsThread } from './ContentCommentsThread';
import type { CommentItemData } from './CommentItem';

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

const CONTENT_ID = '11111111-1111-1111-1111-111111111111';
const VIEWER = '00000000-0000-0000-0000-0000000000aa';
const AUTHOR = '00000000-0000-0000-0000-0000000000bb';
const REPLY_AUTHOR = '00000000-0000-0000-0000-0000000000cc';

function makeComment(overrides: Partial<CommentItemData> = {}): CommentItemData {
  return {
    id: 'c1',
    body: 'Comentário top-level',
    hidden_at: null,
    created_at: new Date(Date.now() - 60_000).toISOString(),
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

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockFetch(seq: Response[]) {
  let i = 0;
  const fn = vi.fn(
    async (_input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
      const r = seq[Math.min(i, seq.length - 1)];
      i += 1;
      return r;
    }
  );
  vi.stubGlobal('fetch', fn);
  return fn;
}

describe('ContentCommentsThread', () => {
  beforeEach(() => vi.useRealTimers());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders empty state when there are no comments', () => {
    render(
      <ContentCommentsThread
        contentId={CONTENT_ID}
        contentSlug="atum-bowl"
        initialComments={[]}
        initialNextCursor={null}
        viewerProfileId={VIEWER}
        isContentCreator={false}
        canComment
      />
    );
    expect(screen.getByText(/Seja a primeira pessoa/i)).toBeInTheDocument();
  });

  it('renders provided list of comments', () => {
    const comments = [makeComment(), makeComment({ id: 'c2', body: 'Outro comentário' })];
    render(
      <ContentCommentsThread
        contentId={CONTENT_ID}
        contentSlug="atum-bowl"
        initialComments={comments}
        initialNextCursor={null}
        viewerProfileId={VIEWER}
        isContentCreator={false}
        canComment
      />
    );
    expect(screen.getByText('Comentário top-level')).toBeInTheDocument();
    expect(screen.getByText('Outro comentário')).toBeInTheDocument();
  });

  it('shows "Faça login para comentar" when canComment=false', () => {
    render(
      <ContentCommentsThread
        contentId={CONTENT_ID}
        contentSlug="atum-bowl"
        initialComments={[]}
        initialNextCursor={null}
        viewerProfileId={null}
        isContentCreator={false}
        canComment={false}
      />
    );
    expect(screen.getByTestId('comments-locked')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('submits a new comment and prepends it to the list', async () => {
    const fetchMock = mockFetch([jsonResponse(201, { comment_id: 'c-new' })]);
    render(
      <ContentCommentsThread
        contentId={CONTENT_ID}
        contentSlug="atum-bowl"
        initialComments={[makeComment()]}
        initialNextCursor={null}
        viewerProfileId={VIEWER}
        isContentCreator={false}
        canComment
      />
    );
    const textarea = screen.getByLabelText('Escreva um comentário') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Comentário novo' } });
    const submit = screen.getByRole('button', { name: /Publicar/i });
    await act(async () => {
      submit.click();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/catalog/comments');
    expect(init?.method).toBe('POST');
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({ content_id: CONTENT_ID, body: 'Comentário novo' });
    expect(screen.getByText('Comentário novo')).toBeInTheDocument();
    // Original comment ainda está lá depois do prepend.
    expect(screen.getByText('Comentário top-level')).toBeInTheDocument();
  });

  it('rejects empty submission via local validation', async () => {
    const fetchMock = mockFetch([jsonResponse(201, { comment_id: 'x' })]);
    render(
      <ContentCommentsThread
        contentId={CONTENT_ID}
        contentSlug="atum-bowl"
        initialComments={[]}
        initialNextCursor={null}
        viewerProfileId={VIEWER}
        isContentCreator={false}
        canComment
      />
    );
    const submit = screen.getByRole('button', { name: /Publicar/i });
    expect(submit).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows quota message with reset when API returns 402', async () => {
    const resetAt = new Date(Date.now() + 3_600_000).toISOString();
    mockFetch([jsonResponse(402, { error: 'quota_exceeded', reset_at: resetAt })]);
    render(
      <ContentCommentsThread
        contentId={CONTENT_ID}
        contentSlug="atum-bowl"
        initialComments={[]}
        initialNextCursor={null}
        viewerProfileId={VIEWER}
        isContentCreator={false}
        canComment
      />
    );
    const textarea = screen.getByLabelText('Escreva um comentário') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Tentando postar' } });
    const submit = screen.getByRole('button', { name: /Publicar/i });
    await act(async () => {
      submit.click();
    });
    expect(screen.getByTestId('comments-quota')).toBeInTheDocument();
    // Form deve sumir após bloqueio para evitar tentativas adicionais.
    expect(screen.queryByLabelText('Escreva um comentário')).toBeNull();
  });

  it('loads more older comments when cursor is present', async () => {
    const older = makeComment({ id: 'c-old', body: 'mais antigo' });
    const fetchMock = mockFetch([
      jsonResponse(200, { comments: [older], next_cursor: null }),
    ]);
    render(
      <ContentCommentsThread
        contentId={CONTENT_ID}
        contentSlug="atum-bowl"
        initialComments={[makeComment()]}
        initialNextCursor={new Date(Date.now() - 120_000).toISOString()}
        viewerProfileId={VIEWER}
        isContentCreator={false}
        canComment
      />
    );
    const loadMore = screen.getByTestId('comments-load-more');
    await act(async () => {
      loadMore.click();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/api/catalog/comments?');
    expect(String(url)).toContain('content_id=' + CONTENT_ID);
    expect(String(url)).toContain('before_created_at=');
    expect(screen.getByText('mais antigo')).toBeInTheDocument();
  });

  it('renders a reply nested under its parent (1-level)', () => {
    const top = makeComment({ id: 'top1', body: 'Pergunta' });
    const reply = makeComment({
      id: 'reply1',
      body: 'Resposta direta',
      parent_comment_id: 'top1',
      created_at: new Date().toISOString(),
      author: {
        profile_id: REPLY_AUTHOR,
        handle: 'ana',
        name: 'Ana',
        avatar_url: null,
      },
    });
    render(
      <ContentCommentsThread
        contentId={CONTENT_ID}
        contentSlug="atum-bowl"
        initialComments={[top, reply]}
        initialNextCursor={null}
        viewerProfileId={VIEWER}
        isContentCreator={false}
        canComment
      />
    );
    const replyArticle = screen.getByText('Resposta direta').closest('article');
    expect(replyArticle?.className).toMatch(/pl-9|pl-12/);
    expect(screen.getByText('Pergunta')).toBeInTheDocument();
  });
});
