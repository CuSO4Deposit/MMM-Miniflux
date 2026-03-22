# MMM-Miniflux

MagicMirror² module that fetches and displays articles from a Miniflux RSS reader instance.

## Tech Stack

- MagicMirror² third-party module (plain JS, no build step)
- Miniflux REST API v1 (`X-Auth-Token` auth)
- Node.js 18+ (node_helper uses built-in fetch)

## Project Structure

```
MMM-Miniflux/
├── MMM-Miniflux.js      # Frontend module (browser-side rendering)
├── node_helper.js        # Backend (API calls + polling)
├── MMM-Miniflux.css      # Styles
├── package.json          # Module metadata (no npm dependencies)
└── AGENTS.md
```

## Architecture

### Data Flow

1. Frontend `start()` → `sendSocketNotification("SET_CONFIG", config)` sends config to node_helper
2. node_helper fetches Miniflux API immediately, then polls on `updateInterval`
3. node_helper → `sendSocketNotification("ENTRIES_RESULT", data)` returns entry list
4. Frontend `socketNotificationReceived` receives data → `updateDom()` re-renders

### Miniflux API

- Endpoint: `GET {baseUrl}/v1/entries`
- Auth: `X-Auth-Token: {apiKey}` header
- Key params: `status` (unread/read), `limit`, `order` (published_at), `direction` (desc)
- Response: `{ total, entries: [{ id, title, url, author, content, published_at, status, reading_time, feed: { title, category } }] }`

### Config Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| baseUrl | string | required | Miniflux instance URL, e.g. `https://rss.example.com` |
| apiKey | string | required | Miniflux API Key |
| updateInterval | number | 300000 | Polling interval in ms (default 5 min) |
| maxItems | number | 10 | Max number of entries to display |
| onlyUnread | boolean | true | Show only unread entries |
| showDescription | boolean | true | Show article description/summary |
| showPublishDate | boolean | true | Show publish date |
| showSourceTitle | boolean | true | Show source feed name |
| truncateDescription | number | 100 | Truncate description to N chars, 0 = no truncation |
| animationSpeed | number | 1000 | DOM update animation duration in ms |

### MagicMirror Module Lifecycle

- `Module.register("MMM-Miniflux", { ... })` registers the module
- `defaults` defines default config, shallow-merged with user config into `this.config`
- `getDom()` returns an HTMLElement, called on each `updateDom()`
- `getStyles()` returns CSS file path array
- node_helper uses `NodeHelper.create({ ... })` with `setTimeout` recursion for polling

## Dev Notes

- node_helper is a singleton (shared across all module instances), but this module typically has only one instance
- Uses Node 18+ built-in fetch — no npm dependencies needed
- Description is extracted as plain text from `entry.content` (HTML), then truncated
- Time formatting uses simple relative time calculation
