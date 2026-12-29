# Tuple: Product Requirements Document

| | |
| --- | --- |
| **Product** | Tuple, chat with your SQL database, Google Sheets and documents |
| **Owner** | Sandeep Mehta |
| **Version** | 1.1 (draft for review) |
| **Date** | 28 December 2026 |
| **Live site** | https://asktuple.vercel.app |
| **Code** | https://github.com/sandeepmehta08/tuple |

**How to read this document.** It describes what Tuple does today and what should come next. "Built" means the feature is in the code. Items marked *proposed* are suggestions that the owner still has to confirm.

**What changed in 1.1:** the product was renamed from wuup to Tuple, the website was redesigned, and chart answers now have Chart, Rows and SQL tabs.

---

## 1. Overview

Tuple lets people ask questions about their data in plain English. It writes the SQL query, checks that the query is safe, runs it, and shows the answer together with the exact query behind it.

It works with three kinds of data:

- **SQL databases** (PostgreSQL)
- **Google Sheets**
- **Documents** (PDF, Word, text, Markdown and CSV files)

What sets it apart is proof. Every answer from a database shows the SQL that ran, and the tables and charts are built from the rows the database returned, not from numbers the AI wrote.

## 2. Problem

Many people need answers from data they cannot easily reach:

- **They don't know SQL.** A simple question such as "which products sold the most?" has to wait for a developer or analyst.
- **Dashboards only answer planned questions.** A new question usually means a new report.
- **General AI chat tools can't be trusted with numbers.** They can invent figures, and they rarely show where a number came from.
- **Connecting a real database to an AI feels risky.** Owners worry about changed data, exposed passwords and private columns.
- **Data is spread out.** Orders are in a database, targets in a sheet and policies in a PDF.

## 3. Goals and non-goals

### Goals

1. A person with no SQL knowledge can get a correct answer from their own data.
2. Every data answer can be checked by looking at its query or source.
3. Tuple can never change the user's data.
4. A new visitor can try the product without signing up or connecting anything.
5. The product costs users nothing beyond their own AI provider's bill.

### Non-goals

- Editing, adding or deleting data in a connected source
- Replacing full dashboard tools with scheduled reports and saved dashboards
- Copying the user's database into Tuple
- Team workspaces, shared chats and roles (not in this version)

## 4. Target users

| User | What they need | Example question |
| --- | --- | --- |
| **Online shop owner or manager** | Quick sales answers without a report | "Top 10 products by revenue last month, excluding cancelled orders" |
| **Product manager** | Usage numbers and trends | "How many users added to cart and then purchased this week?" |
| **Support lead** | A view of the backlog and response times | "Open urgent tickets older than a day, by assignee" |
| **Sales or finance person** | Answers from spreadsheets | "Budget vs actual by department for September" |
| **Developer or data owner** | A safe way to give others access | Connects the database, picks the tables, hides private columns |

The first four ask the questions. The developer or data owner decides whether Tuple can be trusted with the data, so safety matters as much as good answers.

## 5. User journeys

**A. Try it first.** A visitor chooses *Try the demo*, gets a private guest account, and asks a question. No sign-up is needed. Where the server has a sample shop database set up, the demo is connected to it. The live site does not have one yet, so its demo has no SQL data to ask about.

**B. Connect a database.**

1. Sign up with email and password, or with Google.
2. Paste a PostgreSQL connection link. Tuple tests it before saving anything.
3. Tick the tables Tuple may read.
4. Review the columns hidden for privacy.
5. Name the source and start asking.

**C. Ask and check.**

1. Ask a question in plain English.
2. If the question is unclear, Tuple asks one short question back.
3. Watch the answer appear, with a table or chart where it helps.
4. Open the query to see exactly what ran. On a chart, switch between the Chart, Rows and SQL tabs.
5. Use a suggested follow-up, or export the result.

**D. Keep going for free.** After the free messages run out, the user adds their own AI key in Settings and continues without a Tuple limit.

## 6. Features and requirements

**Status:** Built, Partial (works, with a known gap) or Planned.

### 6.1 Accounts and demo

Visitors can try Tuple quickly and decide if it is useful before they share any data.

| ID | Requirement | Status |
| --- | --- | --- |
| A1 | Sign up and log in with email and password (at least 10 characters) | Built |
| A2 | Sign in with Google, when the server has it set up | Built |
| A3 | Start a demo with no sign-up. Each visitor gets a separate guest account with 15 messages, which expires after 24 hours | Built |
| A7 | Give demo visitors a sample shop database to ask about | Partial |
| A4 | Change password while signed in | Built |
| A5 | Reset a forgotten password by email | Planned |
| A6 | Confirm the email address of new accounts | Planned |

**Known gap (A7):** the sample shop works on a local copy, but the live site has no sample database connected.

**Done when:** a visitor can ask a first demo question without entering any details, and one demo visitor can never see another's data.

### 6.2 Data connections

Data owners choose exactly what Tuple can read, so private data stays private.

| ID | Requirement | Status |
| --- | --- | --- |
| D1 | Connect a PostgreSQL database with a connection link, tested before it is saved | Built |
| D2 | Choose which tables Tuple can read | Built |
| D3 | Hide columns that look sensitive (passwords, tokens, card numbers and similar) by default, and let the user edit the list | Built |
| D4 | Connect a Google Sheet by sharing it with Tuple as a Viewer | Built |
| D5 | Choose which tabs of a Google Sheet Tuple can read | Partial |
| D6 | Rename, refresh, change or remove a connection at any time | Built |
| D7 | Connect a MySQL database | Planned |

**Known gap (D5):** the user's choice of tabs is saved, but it is not enforced when a sheet is read. Until this is fixed, treat every tab of a shared spreadsheet as readable.

**Done when:** a query that touches a table the user did not share, or a hidden column, is refused before it runs.

### 6.3 Chat and answers

Users get a clear answer with the proof behind it, so they can trust the number.

| ID | Requirement | Status |
| --- | --- | --- |
| C1 | Turn a plain English question into one SQL query, run it and explain the result | Built |
| C2 | Show the exact query for each data answer, with a copy button | Built |
| C3 | Show the answer as it is being written, with a stop button | Built |
| C4 | Ask one short question when the request is unclear, instead of guessing | Built |
| C5 | Suggest up to three follow-up questions | Built |
| C6 | Regenerate an answer, and rate it good or bad | Built |
| C7 | Save chats, and let users search, rename, pin and delete them | Built |
| C8 | Choose which data sources a chat can use | Built |
| C9 | Export a chat as a Markdown file | Built |

**Done when:** every figure from a database comes from a query result, and a failed or empty query is reported plainly and never filled in with a guess.

### 6.4 Tables and charts

Users see results visually, so patterns are easy to spot and share.

| ID | Requirement | Status |
| --- | --- | --- |
| V1 | Show query results as a table that can be filtered | Built |
| V2 | Show bar, line and pie charts, with tabs for Chart, Rows and SQL (the SQL tab appears when a query was run) | Built |
| V3 | Build database tables and charts only from rows the query returned | Built |
| V4 | Download tables as CSV, and charts as PNG, SVG or CSV | Built |

**Done when:** the values in a chart match the rows in its Rows tab.

### 6.5 Documents

Users get answers from their files with page references, so they can check the original text.

| ID | Requirement | Status |
| --- | --- | --- |
| K1 | Upload PDF, Word, text, Markdown and CSV files, up to 20 MB each | Built |
| K2 | Show indexing progress, and allow a retry after a failure | Built |
| K3 | Answer from documents with numbered citations | Built |
| K4 | Delete a document together with its stored text | Built |
| K5 | Read scanned PDFs (images of text) | Planned |

**Done when:** a citation shows an excerpt of the passage it came from, with the page number where the file has pages.

### 6.6 Research and web search

Users get a full report for bigger questions, instead of a single number.

| ID | Requirement | Status |
| --- | --- | --- |
| R1 | Search the web for a question when the user turns it on, and cite the pages used | Built |
| R2 | Research mode: plan up to 5 steps, gather facts from data, documents and the web, then write a cited report | Built |
| R3 | Show each research step while it runs | Built |

One research run counts as 3 free messages.

**Done when:** a report is still written from what was found, even if the time limit for the steps (3 minutes) is reached.

### 6.7 Settings and AI models

Regular users can add their own AI key, so the free plan does not limit them.

| ID | Requirement | Status |
| --- | --- | --- |
| S1 | Add a key from OpenAI, Anthropic, OpenRouter, Gemini or Groq. It is checked before saving and stored encrypted | Built |
| S2 | Choose a model, or leave it on Auto | Built |
| S3 | Set personal context, answer style and custom instructions | Built |
| S4 | See usage for the last 30 days | Built |
| S5 | Download profile, chats and the list of sources, delete all chats, or delete the account | Built |

**Done when:** a saved key is never shown in full again, and Tuple stops using it as soon as it is removed.

### 6.8 Website and design

Visitors understand what Tuple does, and can start the demo from any page.

| ID | Requirement | Status |
| --- | --- | --- |
| W1 | Home page that explains the product and shows an example answer | Built |
| W2 | Separate pages for Features, Security and Pricing | Built |
| W3 | Pages for each data source, use cases, AI providers and using your own key | Built |
| W4 | One look across the website and app: the (tuple) wordmark, dark ink and orange colours, and a light pixel texture | Built |
| W5 | Small, simple animations | Built |

**Done when:** every page works on phone and desktop, and no page scrolls sideways.

## 7. Safety and privacy

This is the most important part of the product. The rules below are enforced in code. They do not depend on the AI behaving well.

| Rule | How it works |
| --- | --- |
| **Read-only** | Each query must be a single `SELECT`. It is parsed with PostgreSQL's own parser, then run in a read-only transaction that is always rolled back |
| **Only shared tables** | Every table in a query, including joins and subqueries, must be one the user shared. System tables are always blocked |
| **Hidden columns** | They cannot be selected, filtered on or reached with `*` |
| **Safe functions only** | A query may use only functions from an approved list |
| **Limits** | 100 rows and 50 KB per query, and 10 seconds of running time |
| **Encryption** | Connection links and AI keys are encrypted with AES-256-GCM before they are stored |
| **Network protection** | Private and internal network addresses are refused |
| **Untrusted text** | The AI is told to treat text in documents, web pages and records as data, not as instructions. This one is guidance to the AI, so the rules above are the real protection |

**What the AI provider receives:** the question, recent messages in the chat, a summary of table and column names, a few example rows, the rows a query returned and any matching document passages. It never receives the connection link or any value from a hidden column (it may see the column's name).

Documents are always prepared for search with Google's Gemini, even when the user's own key is from another provider.

**What Tuple stores:** the account, chats and answers (including result rows shown in them), uploaded document text, and table and column names. It does not copy the user's database.

**Deleting an account** removes the user's chats, connections, documents and usage records. An interrupted deletion is finished automatically.

**Advice to give users:** connect with a database user that can only read. It is a second lock that does not depend on Tuple.

## 8. Quality requirements

Targets in this table are *proposed*. The user test result is in section 11.

| Area | Requirement |
| --- | --- |
| **Speed** | The first words of a normal answer appear within 5 seconds for 90% of questions |
| **Reliability** | The site and API are available 99% of each month |
| **Accuracy** | At least 90% correct on a fixed set of 50 test questions about the sample shop |
| **Accessibility** | No serious or critical issues in automated checks, and full keyboard use |
| **Devices** | Works on current desktop and mobile browsers |
| **Errors** | Messages say what went wrong and what to do next, and never reveal passwords or keys |

### Usage limits in place today

| Action | Limit |
| --- | --- |
| Message length | 8,000 characters |
| Chat messages | 20 per minute per user |
| Uploads | 10 per hour, 20 documents per user |
| Google Sheets | 500 rows per read |
| Connection tests and saves | 10 per 10 minutes per user |
| Login attempts | 20 per 15 minutes per network address |

The server owner can change the message, chat and upload limits in the settings file.

## 9. Technical overview

```mermaid
flowchart LR
    U[User's browser] --> W[Website<br/>Next.js]
    U --> A[API server<br/>Express]
    A --> M[(MongoDB<br/>accounts, chats, documents)]
    A --> B[AI layer<br/>prompts, SQL checks]
    B --> L[AI provider<br/>Gemini or the user's own key]
    B --> P[(User's PostgreSQL<br/>read-only)]
    B --> G[Google Sheets<br/>read-only]
    B --> S[Web search]
```

| Part | Job | Technology |
| --- | --- | --- |
| `apps/web` | Website and chat screen | Next.js, React, Tailwind CSS |
| `apps/api` | Accounts, chats, limits and connections | Node.js, Express |
| `packages/brain` | Writes, checks and runs queries, and talks to AI providers | TypeScript, PostgreSQL parser |
| `packages/ingestor` | Reads documents and prepares them for search | TypeScript, Gemini embeddings |
| `packages/models`, `packages/contracts` | Shared data shapes and rules | Mongoose, Zod |

**How one question is answered:** the AI sees the table and column names → writes a query → Tuple checks it → the database runs it read-only → the AI explains the rows → the user sees the answer, the table or chart, and the query. If a query fails, the AI reads the error and can try again.

**Dependencies:** MongoDB, a Gemini key for the free plan and document search, a Google service account for Sheets, and a Google client ID for Google sign-in.

**Hosting:** the website runs on Vercel, the API server on Render and the database on MongoDB Atlas. A push to the `main` branch on GitHub updates the website and the server. The free Render server sleeps when nobody uses it, so the first request after a break can take about a minute.

## 10. Plans and limits

| | Demo | Free | Your own key |
| --- | --- | --- | --- |
| **Price from Tuple** | Free | Free | Free |
| **Messages** | 15 | 50 in total | No Tuple limit |
| **Lasts** | 24 hours | No end date | No end date |
| **AI model** | Gemini | Gemini | The model the user picks |
| **Who pays for the AI** | Tuple | Tuple | The user, directly to the provider |
| **Safety rules** | Same | Same | Same |

Tuple earns no money in this version. Free and demo messages are a cost to the owner, which is why they are limited.

## 11. Success metrics

**User test:** Tuple was tested with 30+ non-technical users. **85% got a correct answer on their own**, without knowing SQL.

It has no regular users beyond that test yet, so the rest of the product is measured with the checks below. These targets are *proposed*.

| Metric | How it is measured | Target |
| --- | --- | --- |
| Correct answers | A fixed set of 50 questions about the sample shop, with known answers | At least 90% |
| Queries that end in an error | The same 50 questions | Under 10% |
| Unsafe queries blocked | A test set of queries that try to change data, or read hidden columns and tables that were not shared | 100% |
| Answers that show their query or source | Every data and document answer in the tests | 100% |
| Time to the first words of an answer | Timed during the same tests | Within 5 seconds for 90% of questions |

**Main metric:** the share of test questions answered correctly.

## 12. Roadmap, risks and open questions

### Roadmap (*proposed*)

| Phase | Work |
| --- | --- |
| **Now: fixes** | Connect a sample database to the live demo (A7). Enforce the choice of Google Sheets tabs (D5). Show an error when someone logs in with an unknown email, instead of creating an account |
| **Next: trust and accounts** | Password reset and email confirmation. The test questions needed to measure the success metrics |
| **Later: more data** | MySQL support. Scanned PDFs. Connecting Sheets with the user's own Google account |

### Risks

| Risk | Effect | How to reduce it |
| --- | --- | --- |
| The AI gives a wrong answer | The user trusts a wrong number | Always show the query and the real rows, ask when unclear, measure accuracy |
| Private data is sent to an AI provider | Loss of trust | Table selection, hidden columns, and clear wording about what is sent |
| The AI provider is slow, limited or down | Users get no answer | Automatic switch between Gemini models, and users' own keys |
| The free server is asleep when a visitor arrives | A slow first answer | Tell the visitor it is starting, or move to a paid server |
| Free use costs more than expected | Cost to the owner | Message limits, demo limits, and users' own keys |

### Open questions

1. Who is the first group of users to focus on: shop owners, product teams or developers?
2. Should Tuple stay free, or have a paid plan later?
3. Should the 50 free messages renew each month?
4. How long should chats and uploaded documents be kept for inactive accounts?
5. Should a later version let teams share data sources and chats?
6. Should users be able to save a useful question and run it again later?
