# Tuple: chat with your SQL database

**Live website:** https://asktuple.vercel.app

Ask questions about your data in plain English. Tuple writes the SQL, runs it safely and shows you the answer with the query behind it.

You can also chat with Google Sheets and documents.

**Tested with 30+ non-technical users:** 85% got a correct answer on their own, without knowing SQL.

## What it does

- **SQL databases**: connect PostgreSQL, pick the tables to share, and ask.
- **Google Sheets**: share a sheet and ask about it.
- **Documents**: upload PDF or text files and get answers with page references.
- **Tables and charts** built from real query results.
- **Research mode** and web search for bigger questions.
- **AI models**: Gemini by default, or your own OpenAI, Anthropic, OpenRouter or Groq key.

## How a question is answered

1. You ask, for example, "Which products sold the most this year?"
2. The AI reads your table and column names and writes a SQL query.
3. Tuple checks the query. Only one `SELECT` on tables you shared is allowed.
4. The query runs in a read-only transaction, limited to 10 seconds and 100 rows.
5. You see the answer, plus the exact SQL.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and a free [Gemini API key](https://aistudio.google.com/apikey).

1. Install the packages:

   ```
   npm install
   ```

2. Create a file called `apps/api/.env`:

   ```
   GEMINI_API_KEY=your Gemini key
   JWT_SECRET=any long random text
   ENCRYPTION_KEY=64 hex characters
   ```

   To make an `ENCRYPTION_KEY`, run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

3. Start everything:

   ```
   npm run local
   ```

4. Open http://localhost:3000 and choose **Try the demo**.

This starts the website, the server, the sample shop and a local MongoDB, where the app keeps its own accounts and chats.

### Google sign-in (optional)

The Google button appears once you add a client ID:

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type **Web application**.
2. Under **Authorized JavaScript origins**, add `http://localhost` and `http://localhost:3000`.
3. Add `GOOGLE_CLIENT_ID=your client ID` to `apps/api/.env` and start the app again.

### Using MongoDB Atlas instead

To keep accounts and chats online, set `MONGODB_URI` in `apps/api/.env` and run `npm run sample-db` and `npm run dev` in two terminals. For the sample shop, also set `SAMPLE_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres` and `BRIDGE_ALLOW_PRIVATE_HOSTS=true`. Leave that last one out if you put the app online.

## Questions to try

- How many orders did we get each month?
- What are the top 5 products by revenue?
- Which city has the most customers?

## Folders

| Folder | What is inside |
| --- | --- |
| `apps/web` | The website and chat screen (Next.js) |
| `apps/api` | The server (Express) |
| `packages/brain` | The AI part: prompts, SQL checks and running queries |
| `packages/ingestor` | Reads uploaded documents |
| `packages/models`, `packages/contracts` | Shared data shapes |
| `sample-data` | The sample shop database |

## Tests

```
npm test
```

