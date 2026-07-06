# MedPrep Pakistan

## Educational Platform for MDCAT & MBBS Students

A comprehensive web application designed to help Pakistani medical students prepare for MDCAT entry tests and MBBS degree programs.

### Features

- **Dual Student Portals**: Separate dashboards for MDCAT and MBBS students
- **Year-wise MBBS Content**: Organized study materials for all 5 years of MBBS
- **Secure PDF Viewer**: Read-only access to study notes (no downloads)
- **Interactive Quizzes**: Timed tests with auto-grading and detailed results
- **Email Notifications**: Automated reminders 2 days before scheduled quizzes
- **Leaderboards**: Track your performance and compete with peers
- **Student Surveys**: Provide feedback to improve the platform
- **Admin Panel**: Complete management system for content and users

### Tech Stack

- **Frontend**: React 18, TailwindCSS, React Router v6
- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT (JSON Web Tokens)
- **File Storage**: Google Drive (dual service accounts — separate folders for MBBS and MDCAT)
- **Email**: Nodemailer with Gmail SMTP
- **Scheduling**: Node-cron for automated tasks

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd medprep-pakistan
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with PostgreSQL DATABASE_URL and Google Drive service account credentials
   ```

4. **Set up the database**
   ```bash
   npm run db:generate
   npm run db:push
   ```

5. **Start development servers**
   ```bash
   npm run dev
   ```

   - Frontend: http://localhost:3000
   - Backend: http://localhost:5000

### Project Structure

```
medprep-pakistan/
├── client/                 # React frontend
│   ├── public/
│   └── src/
│       ├── components/     # Reusable components
│       ├── pages/          # Page components
│       ├── context/        # React Context (Auth)
│       ├── utils/          # Utility functions
│       └── App.js
├── server/                 # Express backend
│   ├── models/            # Prisma-backed data access layer
│   ├── lib/               # Prisma client, Google Drive storage helpers
│   ├── prisma/            # Database schema (project root)
│   ├── routes/            # API routes
│   ├── middleware/        # Custom middleware
│   ├── controllers/       # Route controllers
│   ├── config/            # Configuration files
│   └── index.js           # Server entry point
└── package.json
```

### Color Theme

- **Primary Blue**: #185FA5 (MDCAT)
- **Purple**: #534AB7 (MBBS)
- **Green**: #27500A (Success)
- **Amber**: #854F0B (Warning)
- **Red**: #791F1F (Error)

### User Roles

1. **MDCAT Students**: Access to MDCAT-specific content and quizzes
2. **MBBS Students**: Year-wise access to MBBS content (Years 1-5)
3. **Admin**: Full platform management capabilities

### Security Features

- Password hashing with bcrypt
- JWT-based authentication
- Protected routes with role-based access control
- PDF download prevention (disabled right-click, Ctrl+S, Ctrl+P)
- Rate limiting on API endpoints
- Input validation and sanitization

### Google Drive Storage Setup

MedPrep uses **two separate Google service accounts** so MBBS and MDCAT materials stay isolated:

| Variable | Purpose |
|----------|---------|
| `MBBS_GOOGLE_SERVICE_ACCOUNT_EMAIL` | MBBS service account email |
| `MBBS_GOOGLE_PRIVATE_KEY` | MBBS service account private key (PEM) |
| `MBBS_GOOGLE_DRIVE_FOLDER_ID` | Root folder ID for MBBS uploads |
| `MDCAT_GOOGLE_SERVICE_ACCOUNT_EMAIL` | MDCAT service account email |
| `MDCAT_GOOGLE_PRIVATE_KEY` | MDCAT service account private key (PEM) |
| `MDCAT_GOOGLE_DRIVE_FOLDER_ID` | Root folder ID for MDCAT uploads |

**Setup steps (repeat for each account):**

1. Create a Google Cloud project and enable the **Google Drive API**.
2. Create a **Service Account** and download the JSON key.
3. Create a folder in Google Drive and **share it with the service account email** (Editor access).
4. Copy the folder ID from the Drive URL (`https://drive.google.com/drive/folders/FOLDER_ID`).
5. Set `*_GOOGLE_SERVICE_ACCOUNT_EMAIL` and `*_GOOGLE_PRIVATE_KEY` in `.env`.
   - For multiline keys in `.env`, replace newlines with `\n`.

Uploads are stored in the shared folder, made publicly readable via Drive permissions, and streamed back through the API for the in-app viewer.

### License

MIT License - QuartX Technologies
