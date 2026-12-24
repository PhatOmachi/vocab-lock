/* Vocab Lock – rule có sẵn cho từng site khi dịch nội dung chính của trang.
   Mỗi rule: id, match{host,path,generator}, root, blocks, skip, dynamic, shadow, source.
   host: chuỗi HOẶC mảng chuỗi; '*.x.com' khớp 'a.x.com' và 'x.com'; path là chuỗi regex;
   generator là chuỗi con của <meta name="generator" content>. */
export const SITE_RULES = [
  {
    id: 'hn',
    match: { host: ['news.ycombinator.com'], path: null, generator: null },
    root: null,
    blocks: ['.titleline', '.commtext', '.toptext'],
    skip: ['.reply'],
    dynamic: false,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'se',
    match: {
      host: ['stackoverflow.com', '*.stackexchange.com', 'superuser.com', 'serverfault.com', 'askubuntu.com'],
      path: null,
      generator: null
    },
    root: null,
    blocks: ['.s-prose', '.comment-copy'],
    skip: [],
    dynamic: false,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'github',
    match: { host: ['github.com'], path: null, generator: null },
    root: null,
    blocks: ['.markdown-body', '.comment-body', '.js-comment-body'],
    skip: [],
    dynamic: true,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'discourse',
    match: { host: null, path: null, generator: 'Discourse' },
    root: null,
    blocks: ['.topic-post .cooked', '.fancy-title'],
    skip: [],
    dynamic: true,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'reddit',
    match: { host: ['www.reddit.com', 'reddit.com'], path: null, generator: null },
    root: null,
    blocks: ['shreddit-post [slot="text-body"]', 'shreddit-post [slot="title"]', 'shreddit-comment [slot="comment"]'],
    skip: [],
    dynamic: true,
    shadow: true,
    source: 'builtin'
  },
  {
    id: 'x',
    match: { host: ['x.com', 'twitter.com'], path: null, generator: null },
    root: null,
    blocks: ['[data-testid="tweetText"]'],
    skip: [],
    dynamic: true,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'lobsters',
    match: { host: ['lobste.rs'], path: null, generator: null },
    root: null,
    blocks: ['.comment_text', '.story_text', '.link a.u-url'],
    skip: [],
    dynamic: false,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'devto',
    match: { host: ['dev.to'], path: null, generator: null },
    root: null,
    blocks: ['#article-body', '.comment__body'],
    skip: [],
    dynamic: true,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'hashnode',
    match: { host: ['*.hashnode.dev'], path: null, generator: null },
    root: null,
    blocks: ['#post-content-wrapper'],
    skip: [],
    dynamic: false,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'quora',
    match: { host: ['www.quora.com'], path: null, generator: null },
    root: null,
    blocks: ['.q-box.qu-userSelect--text'],
    skip: [],
    dynamic: true,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'medium',
    match: { host: ['medium.com', '*.medium.com'], path: null, generator: null },
    root: null,
    blocks: ['article section'],
    skip: [],
    dynamic: false,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'substack',
    match: { host: ['*.substack.com'], path: null, generator: null },
    root: null,
    blocks: ['.available-content', '.comment-body'],
    skip: [],
    dynamic: false,
    shadow: false,
    source: 'builtin'
  },
  {
    id: 'iximiuz',
    match: { host: ['labs.iximiuz.com'], path: null, generator: null },
    root: 'main',
    blocks: null,
    skip: ['.xterm', '[class*="terminal"]', 'pre'],
    dynamic: true,
    shadow: false,
    source: 'builtin'
  }
];
