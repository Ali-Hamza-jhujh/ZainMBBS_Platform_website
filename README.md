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
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **File Storage**: Cloudinary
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
   # Edit .env with your configuration
   ```

4. **Start development servers**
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
│   ├── models/            # MongoDB models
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

### License

MIT License - QuartX Technologies
