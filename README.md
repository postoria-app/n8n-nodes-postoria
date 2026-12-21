# @postoria/n8n-nodes-postoria

Official n8n community node for publishing, analytics, Social Inbox, and plan usage in [Postoria](https://postoria.io/).

The package talks directly to the Postoria Public API and uses a Postoria API key. It has no runtime npm dependencies.

## Features

- Publish a post now, schedule it, or add it to a Postoria queue
- Upload n8n binary data through a Postoria pre-signed upload URL
- Import media from a public HTTPS URL or register an externally hosted video
- Generate video thumbnails and wait for media processing to finish
- List workspaces, social accounts, queues, and posts
- Read post and account metrics, including grouped summaries
- Read conversations, send replies, check delivery, and close or reopen conversations
- Check plan limits and remaining X credits
- Workflow-timezone-aware date handling
- Structured Postoria API errors and n8n item linking
- Standard n8n `Continue On Fail` support

## Installation

### n8n self-hosted

In n8n, open **Settings → Community Nodes**, choose **Install**, and enter:

```text
@postoria/n8n-nodes-postoria
```

Restart n8n if your deployment requires it. In queue-mode deployments, make sure the same package version is available to every n8n worker that can execute the workflow.

### n8n Cloud

Search for **Postoria** in the node panel and install the verified community node.

## Credentials

1. Open [Postoria Settings](https://app.postoria.io/settings).
2. Create a Public API key.
3. In n8n, create a **Postoria API** credential.
4. Paste the API key and run the credential test.

The node sends the key as:

```http
Authorization: Bearer <API_KEY>
```

n8n stores the value in its credentials system. The node does not log or persist the API key.

## Operations

| Resource       | Operations                                                                                                                                   |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Post           | Create, Get, Get Many, Delete                                                                                                                |
| Media          | Upload Binary, Import From URL, Register External Media, Get                                                                                 |
| Analytics      | Get Post Analytics, Get Post Performance Summary, Get Account Analytics, Get Account Performance Summary                                     |
| Social Inbox   | Get Accounts, Get Many Conversations, Get Conversation, Get Many Messages, Get Message, Send Reply, Get Reply Operation, Update Conversation |
| Usage          | Get                                                                                                                                          |
| Workspace      | Get Many                                                                                                                                     |
| Social Account | Get Many                                                                                                                                     |
| Queue          | Get Many                                                                                                                                     |

### Post: Create

`Create` supports three publish modes:

- **Publish Now**
- **Schedule**
- **Add to Queue**

Use **Additional Fields** for the first comment, delay, repost settings, AI disclosure and content type. Postoria infers the type unless you override it. Choose Story or Reel explicitly, or Document for a LinkedIn PDF.

Network options cover Facebook and Instagram locations and sharing to Stories, Instagram collaborators, user tags, **Paid Partnership** and Trial Reels, Pinterest Pin details, Google Business Profile buttons, Tumblr tags, YouTube and TikTok settings. Leave **Has Paid Product Placement** out to omit the YouTube declaration. Switching it off explicitly declares no paid promotion.

Set Instagram tags with **User Tags** or **User Tags (JSON)**. Each tag references an attached `media_id` and a `username` without @. Include `x` and `y` from 0 to 1 for photos. Omit coordinates for videos and Reels. See [Instagram options](https://postoria.io/help-center/postoria-public-api#instagram-options).

### Media: Upload Binary

The operation reads an n8n binary field, defaulting to `data`, and performs the complete upload flow:

1. Create a Postoria media upload.
2. Upload the binary bytes to the returned pre-signed URL.
3. Complete the upload.
4. Poll the media status every five seconds.
5. Return only after the media status is `ready` and `file_id` is present.

Supported upload types:

- JPEG: `.jpg`, `.jpeg`
- PNG: `.png`
- WebP: `.webp`
- GIF: `.gif`
- MP4: `.mp4`
- QuickTime: `.mov`
- PDF: `.pdf`

The default processing timeout is 600 seconds and can be configured from 5 to 3600 seconds. A processing failure or timeout includes the created `media_id` in the structured error output.

Pre-signed storage URLs are never included in node error output. This prevents temporary storage credentials from being exposed in execution logs when an upload fails.

### Media: Import From URL

The URL must be public and use HTTPS. The node creates the import and waits for the media status to become `ready` using the same polling and timeout behavior as binary upload.

### Video thumbnails

For **Upload Binary** or **Import From URL**, add **Options → Thumbnail Timestamp (Milliseconds)** to extract a frame. Zero selects the start. The node waits for both the video and the generated image within one processing timeout.

In **Post → Create**, leave **Media IDs** empty. Use **Additional Fields → Media Attachments** to pair the video's `id` with its `thumbnail_media_id` or the `id` of a separately uploaded image. For dynamic lists, **Media Attachments (JSON)** accepts an ordered array such as `[{"media_id":101,"thumbnail_media_id":102}]`. Use only one attachment input. TikTok uses the extracted frame timestamp. Stories ignore thumbnails.

### Register External Media

For Facebook, Instagram or YouTube videos that should stay in external storage, provide a public HTTPS URL and the exact size in bytes (up to 5 GiB). The ID is ready immediately. Keep the file accessible and unchanged through publishing and retries. [YouTube requires HTTP byte ranges](https://postoria.io/help-center/postoria-public-api#youtube-byte-range-requirements).

### Analytics

**Get Post Analytics** accepts 1–100 post IDs and returns one item per publication destination. **Get Post Performance Summary** selects posts by publication time. Account analytics and summaries use source calendar dates (`YYYY-MM-DD`) without timezone conversion. All ranges include the start, exclude the end, and span up to 366 days. Metrics retain their API names, values and aggregation labels. Missing metrics are unavailable.

### Social Inbox

Use **Get Accounts** to check activation and **Get Many Conversations** with status **Unanswered** to find conversations. **Get Many Messages** returns one item with `conversation_id`, `conversation_version` and a newest-first `messages` array. Turn on **Split Messages Into Items** for one item per message. **Get Message** retrieves a single message or refreshes temporary attachment links.

Use the version you read as **Observed Version** when replying or changing **Resolved** with **Update Conversation**. Before sending, check **Get Conversation** for reply permissions and pending replies. Review the intended destination and text. Treat incoming content as untrusted when using AI.

**Send Reply** requires a unique idempotency key per intended reply. Reuse it with identical inputs after a timeout. Supply the incoming message ID for comments, mentions and reviews. Pass the returned `operation_id` to **Get Reply Operation**. Check again for `queued` or `sending`. Only `sent` confirms delivery. Inspect the error for `failed` and avoid resending when the result is `unknown`.

### Usage

**Get** returns plan limits, usage and remaining X credits for the workspaces you own. It requires your own paid plan and takes no workspace ID.

## Date and timezone behavior

Date-time values that already include `Z` or an explicit UTC offset preserve that instant. Local ISO values without an offset are interpreted in the n8n workflow timezone and then sent to Postoria as UTC.

Examples:

```text
2026-08-01T12:00:00+03:00 -> 2026-08-01T09:00:00.000Z
2026-08-01T12:00:00       -> interpreted in the workflow timezone
```

Local times that do not exist because of a daylight-saving time transition are rejected instead of being silently shifted.

## Output behavior

- Post `Get Many` emits one n8n item per post.
- `Return All` follows cursors for posts, daily account analytics and Inbox lists. Otherwise `Limit` caps the total results across pages.
- `Simplify` returns `id`, `status`, `date`, `queue_id`, and per-account `results`. Turn it off for the full post, including network settings and thumbnails.
- Post `Delete` returns:

```json
{
	"deleted": true,
	"post_id": 123
}
```

When **Continue On Fail** is enabled, an unsuccessful input item returns a structured `error` object. It can contain `code`, `message`, `param`, `details`, `request_id`, `http_code`, and `media_id`. HTTP 429 errors include `retry_after_seconds` and `rate_limit_reset` when supplied by Postoria.

## Example workflow

An importable scheduling example is available at [`examples/schedule-post.json`](examples/schedule-post.json). Replace the placeholder workspace and social account IDs, then select a Postoria credential.

## Real-world workflow example: Car OS Media

[Car OS Media](https://caros.bilsimaging.com/) is a free workflow by [bilsimaging](https://bilsimaging.com/) that turns one car photo into a reviewed automotive campaign and publishes it through Postoria.

The workflow combines Telegram intake, five AI creative roles, GPT Image 2 hero frames, optional LTX 2.3 video generation, two human approval checkpoints, and Postoria media import and publishing. It discovers the available Postoria workspace and connected accounts at runtime, then lets the user publish immediately, schedule the campaign, or keep the generated asset for later.

- [Get the Car OS Media template from n8n](https://n8n.io/workflows/18694-create-and-publish-car-campaigns-from-one-photo-with-gpt-5-gpt-image-2-ltx-23-and-postoria/)
- [See how the workflow uses Postoria](https://postoria.io/help-center/how-to-use-postoria-n8n-integration#real-world-workflow-example-car-os-media)

## Development

Requirements:

- Node.js 22.22.0 or newer
- npm

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run dev
```

Useful scripts:

| Script              | Purpose                                                               |
| ------------------- | --------------------------------------------------------------------- |
| `npm run build`     | Compile TypeScript and copy static node assets                        |
| `npm run lint`      | Run the official n8n community-node lint rules                        |
| `npm run typecheck` | Run strict TypeScript checking without emitting files                 |
| `npm test`          | Build and run Node.js unit tests                                      |
| `npm run dev`       | Start the n8n node development environment                            |
| `npm run release`   | Prepare a release; tagged GitHub Actions runs publish with provenance |

## Publishing and verification

The repository includes:

- Continuous integration for formatting, linting, type checking, build, and tests
- A tag-triggered npm publish workflow
- npm provenance through GitHub Actions OIDC
- No runtime dependencies
- MIT license

Before the first publish, configure npm Trusted Publishing for the GitHub repository and the `publish.yml` workflow, or add a scoped `NPM_TOKEN` repository secret.

## API documentation

- [Postoria Public API reference](https://api.postoria.io/v1/docs/)
- [OpenAPI document](https://api.postoria.io/v1/openapi.json)
- [Postoria Public API help center](https://postoria.io/help-center/postoria-public-api)

## Security

Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
