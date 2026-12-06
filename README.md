# Vistula Task Manager Extended

**Student:** Ndayishimiye Birezi Prince  
**Student ID:** `73704`  
**Course:** Team Project – IT (Vistula University)  
**Partner:** Lwandile Nonhle Sibanda (`73206`)

## Deployed Links (GitHub Pages)
- **Main Application:** https://vistula-team-project-73704.github.io/vistula-task-manager-extended/
- **Application Info JSON:** https://vistula-team-project-73704.github.io/vistula-task-manager-extended/info.json
- **Statistics Page (Partner PR):** https://vistula-team-project-73704.github.io/vistula-task-manager-extended/statistics.html

## Overview
An extended Task Manager web application built with **HTML, CSS, JavaScript, GitHub Pages, and Supabase (PostgreSQL + REST API)**. Users can create, edit, complete, delete, and filter tasks across custom categories, with all data persisted in Supabase.

## Database Structure
Defined in [`database.sql`](./database.sql):

### Table: `categories`
| Column | Type | Requirements |
| :--- | :--- | :--- |
| `id` | `BIGINT` | Primary key, auto-generated identity |
| `name` | `TEXT` | Required, unique (seeded with `University`, `Work`, `Personal`) |

### Table: `tasks`
| Column | Type | Requirements |
| :--- | :--- | :--- |
| `id` | `BIGINT` | Primary key, auto-generated identity |
| `title` | `TEXT` | Required |
| `description` | `TEXT` | Optional |
| `completed` | `BOOLEAN` | Default `false` |
| `category_id` | `BIGINT` | Foreign key referencing `categories(id)` |

### Relationship Between `categories` and `tasks`
`categories` and `tasks` have a **one-to-many (1:N)** relationship enforced by the foreign key `tasks.category_id -> categories.id`:
- Each **task** belongs to exactly **one category**.
- Each **category** can contain **zero, one, or many tasks**.

## Setup & Deployment
1. Create a new demonstration project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** in Supabase and run [`database.sql`](./database.sql) to create tables, foreign keys, RLS policies, and seed data.
3. Open **Project Settings → API** in Supabase and copy your **Project URL** and **public `anon` key** (never use the `service_role` key).
4. Paste them into [`config.json`](./config.json).
5. Push to GitHub and enable **Settings → Pages → Deploy from branch (`main`, `/root`)**.

## Example Supabase REST API Requests
Replace `<SUPABASE_URL>` and `<ANON_KEY>` with your public Supabase values from `config.json`:

### 1. Retrieve all categories (`GET /categories?select=*`)
```bash
curl -i "<SUPABASE_URL>/rest/v1/categories?select=*" \
  -H "apikey: <ANON_KEY>" \
  -H "Authorization: Bearer <ANON_KEY>"
```

### 2. Create a category (`POST /categories`)
```bash
curl -i -X POST "<SUPABASE_URL>/rest/v1/categories" \
  -H "apikey: <ANON_KEY>" \
  -H "Authorization: Bearer <ANON_KEY>" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=representation" \
  -d '{"name":"Health"}'
```

### 3. Retrieve tasks together with category names (`GET /tasks?select=*,categories(name)`)
```bash
curl -i "<SUPABASE_URL>/rest/v1/tasks?select=*,categories(name)" \
  -H "apikey: <ANON_KEY>" \
  -H "Authorization: Bearer <ANON_KEY>"
```

### 4. Retrieve tasks from a selected category (`GET /tasks?category_id=eq.1`)
```bash
curl -i "<SUPABASE_URL>/rest/v1/tasks?select=*,categories(name)&category_id=eq.1" \
  -H "apikey: <ANON_KEY>" \
  -H "Authorization: Bearer <ANON_KEY>"
```

### 5. Retrieve incomplete tasks (`GET /tasks?completed=eq.false`)
```bash
curl -i "<SUPABASE_URL>/rest/v1/tasks?select=*,categories(name)&completed=eq.false" \
  -H "apikey: <ANON_KEY>" \
  -H "Authorization: Bearer <ANON_KEY>"
```

### 6. Update a task, including its category (`PATCH /tasks?id=eq.1`)
```bash
curl -i -X PATCH "<SUPABASE_URL>/rest/v1/tasks?id=eq.1" \
  -H "apikey: <ANON_KEY>" \
  -H "Authorization: Bearer <ANON_KEY>" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=representation" \
  -d '{"title":"Updated Task Title","completed":true,"category_id":2}'
```

## Merged Pull Requests
- **Partner's PR in this repository (`statistics.html` by `73206`):** `[ADD_LINK_AFTER_MERGE]`
- **My PR in partner's repository (`73206-LwandileNonhleSibanda`):** `[ADD_LINK_AFTER_MERGE]`
