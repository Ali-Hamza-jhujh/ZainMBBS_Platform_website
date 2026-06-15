# Testing Guide for MedPrep Pakistan

## Manual Testing Checklist

### 1. Authentication Testing

#### Registration
- [ ] Register with valid MDCAT student details
- [ ] Register with valid MBBS student details (all years 1-5)
- [ ] Try registering with existing email (should fail)
- [ ] Try registering with weak password (should fail)
- [ ] Try registering with mismatched passwords (should fail)
- [ ] Try registering without selecting role (should fail)
- [ ] Try registering MBBS without selecting year (should fail)
- [ ] Verify email verification link is sent
- [ ] Click email verification link
- [ ] Try using expired verification link

#### Login
- [ ] Login with MDCAT credentials → redirects to /mdcat/dashboard
- [ ] Login with MBBS credentials → redirects to /mbbs/dashboard
- [ ] Login with admin credentials → redirects to /admin/dashboard
- [ ] Try login with wrong password (should fail)
- [ ] Try login with non-existent email (should fail)
- [ ] Try login without selecting role (should fail)
- [ ] Test rate limiting (5 failed attempts should block for 15 min)

#### Session Management
- [ ] Token persists after page refresh
- [ ] Logout clears token and redirects to login
- [ ] Expired token redirects to login
- [ ] Protected routes redirect to login when not authenticated

---

### 2. MDCAT Student Portal Testing

#### Dashboard
- [ ] Stats cards display correct data
- [ ] Subject library shows all 6 subjects
- [ ] Subject cards show note count
- [ ] Upcoming quizzes section displays scheduled quizzes
- [ ] "Start" button appears for active quizzes
- [ ] "Soon" badge appears for upcoming quizzes
- [ ] Profile avatar shows correct initials
- [ ] Notification bell is visible

#### Subject Pages
- [ ] Click Biology → shows Biology notes only
- [ ] Click Chemistry → shows Chemistry notes only
- [ ] Click Physics → shows Physics notes only
- [ ] Click English → shows English notes only
- [ ] Click Logical Reasoning → shows Logical Reasoning notes only
- [ ] Search functionality filters notes correctly
- [ ] Empty state shows when no notes available

#### PDF Viewer
- [ ] PDF loads and displays correctly
- [ ] Right-click is disabled
- [ ] Ctrl+S (save) is blocked
- [ ] Ctrl+P (print) is blocked
- [ ] Browser print dialog doesn't open
- [ ] PDF navigation works (next/previous page)
- [ ] Zoom in/out works
- [ ] Close button returns to subject page

---

### 3. MBBS Student Portal Testing

#### Dashboard
- [ ] Sidebar shows all 5 years
- [ ] User's own year is highlighted
- [ ] Stats reflect only user's own year data
- [ ] Click different year → content changes
- [ ] Stats remain for user's year even when viewing other years
- [ ] Subject grid shows subjects for selected year
- [ ] Progress bars display correctly
- [ ] Scheduled tests appear for user's year

#### Year Navigation
- [ ] Click 1st Year → shows Year 1 subjects
- [ ] Click 2nd Year → shows Year 2 subjects
- [ ] Click 3rd Year → shows Year 3 subjects
- [ ] Click 4th Year → shows Year 4 subjects
- [ ] Click 5th Year → shows Year 5 subjects
- [ ] Each year shows correct subjects

#### Subject Pages
- [ ] Notes filtered by year and subject
- [ ] PDF viewer works same as MDCAT
- [ ] Search works within year/subject

---

### 4. Quiz System Testing

#### Taking Quiz
- [ ] Quiz loads with correct title and info
- [ ] Question counter shows "1 of X"
- [ ] Timer counts down correctly
- [ ] Progress bar updates as questions are answered
- [ ] Can select one option per question
- [ ] Selected option highlights
- [ ] "Previous" button works
- [ ] "Next" button works
- [ ] Last question shows "Submit Quiz" button
- [ ] Auto-submit when timer reaches 0:00
- [ ] Confirmation dialog before submit
- [ ] Cannot go back after submission

#### Quiz Results
- [ ] Score displays correctly (percentage)
- [ ] Correct count matches actual correct answers
- [ ] Wrong count matches actual wrong answers
- [ ] Rank displays correctly
- [ ] Answer review shows all questions
- [ ] User's answer is highlighted
- [ ] Correct answer shown for wrong answers
- [ ] Green checkmark for correct answers
- [ ] Red X for wrong answers
- [ ] "View Leaderboard" button works
- [ ] "Back to Dashboard" button works

---

### 5. Leaderboard Testing

#### General Leaderboard
- [ ] Top 3 podium displays correctly
- [ ] 1st place: gold, center, largest
- [ ] 2nd place: silver, left
- [ ] 3rd place: bronze, right
- [ ] Full ranking table shows all students
- [ ] Current user's row is highlighted
- [ ] Rank numbers are correct
- [ ] Scores are sorted descending

#### Filtering
- [ ] MDCAT students see only MDCAT leaderboard
- [ ] MBBS students see only their year's leaderboard
- [ ] Subject filter works (if applicable)
- [ ] Quiz-specific leaderboard shows only that quiz's results

---

### 6. Survey System Testing

- [ ] Survey page loads correctly
- [ ] Question 1: Can select one satisfaction level
- [ ] Question 2: Can select multiple subjects
- [ ] Question 3: Can type in textarea
- [ ] Submit button works
- [ ] Success message appears after submission
- [ ] Form is disabled after submission
- [ ] Cannot submit twice in same month
- [ ] Message shows if already submitted this month

---

### 7. Admin Panel Testing

#### Login
- [ ] Admin login page is separate
- [ ] Admin credentials work
- [ ] Redirects to /admin/dashboard

#### Dashboard
- [ ] All 4 stat cards show real data
- [ ] Total students count is correct
- [ ] Notes uploaded count is correct
- [ ] Quizzes done count is correct
- [ ] Surveys filled count is correct
- [ ] Recent activity log shows last 10 actions

#### Upload Notes
- [ ] Modal opens on click
- [ ] Can enter title
- [ ] Can select category (MDCAT/MBBS)
- [ ] Year dropdown appears only for MBBS
- [ ] Can select subject
- [ ] Can upload PDF file
- [ ] File size validation (max 50MB)
- [ ] File type validation (PDF only)
- [ ] Upload progress shows
- [ ] Success message after upload
- [ ] Note appears in student portal immediately

#### Schedule Quiz
- [ ] Modal opens on click
- [ ] Can enter quiz title
- [ ] Can select subject
- [ ] Can select category (MDCAT/MBBS)
- [ ] Year dropdown appears only for MBBS
- [ ] Can select scheduled date
- [ ] Can enter duration in minutes
- [ ] Can add multiple questions
- [ ] Each question has 4 options
- [ ] Can select correct answer for each question
- [ ] Can delete questions
- [ ] Submit creates quiz
- [ ] Quiz appears in student portal

#### View Results
- [ ] Table shows all quiz results
- [ ] Can filter by category
- [ ] Can filter by subject/year
- [ ] Export to CSV works
- [ ] CSV contains all data

#### Survey Responses
- [ ] Table shows all survey submissions
- [ ] Shows student name, satisfaction, feedback, date
- [ ] Export to CSV works

#### Student Management
- [ ] Table shows all registered students
- [ ] Search by name works
- [ ] Search by email works
- [ ] Can view student details
- [ ] Delete button works (with confirmation)

---

### 8. Email System Testing

#### Verification Email
- [ ] Sent immediately after registration
- [ ] Contains user's name
- [ ] Contains verification link
- [ ] Link works and verifies account
- [ ] Professional HTML template

#### Quiz Reminder Email
- [ ] Sent exactly 2 days before quiz
- [ ] MDCAT quiz → sent to all MDCAT students
- [ ] MBBS quiz → sent only to matching year students
- [ ] Contains quiz title, subject, date, duration
- [ ] Contains preparation tips
- [ ] Professional HTML template
- [ ] Check CRON job logs for success/failure

---

### 9. Security Testing

#### Input Validation
- [ ] SQL injection attempts are blocked
- [ ] XSS attempts are sanitized
- [ ] HTML tags in inputs are stripped
- [ ] Special characters are handled safely

#### Authentication
- [ ] Cannot access MDCAT routes as MBBS student
- [ ] Cannot access MBBS routes as MDCAT student
- [ ] Cannot access admin routes as student
- [ ] Token tampering redirects to login

#### Rate Limiting
- [ ] 100 requests per 15 min for general API
- [ ] 5 login attempts per 15 min
- [ ] Blocked message appears after limit

#### File Upload
- [ ] Cannot upload non-PDF files
- [ ] Cannot upload files > 50MB
- [ ] Malicious filenames are sanitized

---

### 10. Performance Testing

- [ ] Dashboard loads in < 2 seconds
- [ ] PDF viewer loads in < 3 seconds
- [ ] Quiz submission processes in < 1 second
- [ ] Leaderboard loads in < 2 seconds
- [ ] Search results appear in < 1 second
- [ ] No memory leaks after extended use
- [ ] Smooth animations (60fps)

---

### 11. Responsive Design Testing

#### Mobile (375px)
- [ ] Login page is usable
- [ ] Registration page is usable
- [ ] Dashboard is readable
- [ ] Subject cards stack vertically
- [ ] PDF viewer works
- [ ] Quiz interface is usable
- [ ] Leaderboard is readable
- [ ] Survey form is usable

#### Tablet (768px)
- [ ] All pages render correctly
- [ ] Sidebar collapses/expands properly
- [ ] Two-column layouts work

#### Desktop (1920px)
- [ ] All pages use available space well
- [ ] No horizontal scrolling
- [ ] Content is centered and readable

---

### 12. Browser Compatibility

- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)
- [ ] Mobile Safari (iOS)
- [ ] Chrome Mobile (Android)

---

### 13. Error Handling

- [ ] Network error shows user-friendly message
- [ ] 404 errors redirect appropriately
- [ ] 500 errors show generic message (not stack trace)
- [ ] Form validation errors are clear
- [ ] Toast notifications appear for all actions
- [ ] Loading states show during async operations

---

## Automated Testing (Future)

### Unit Tests
- Authentication functions
- Validation functions
- Helper utilities
- API endpoints

### Integration Tests
- User registration flow
- Quiz submission flow
- Note upload flow
- Email sending

### E2E Tests
- Complete user journey (register → login → take quiz → view results)
- Admin workflow (upload note → schedule quiz → view results)

---

## Load Testing

### Scenarios to Test
- 100 concurrent users taking quizzes
- 1000 students viewing notes simultaneously
- 500 quiz submissions at once
- Email sending to 10,000 students

### Tools
- Apache JMeter
- Artillery
- k6

---

## Reporting Bugs

When reporting bugs, include:
1. Steps to reproduce
2. Expected behavior
3. Actual behavior
4. Screenshots/videos
5. Browser and OS
6. Console errors (if any)
7. Network tab errors (if any)

---

## Test Data

### Test Accounts
```
Admin:
Email: admin@medprep.pk
Password: Admin@123456

MDCAT Student:
Email: mdcat.test@example.com
Password: Test@123456

MBBS Student (Year 1):
Email: mbbs1.test@example.com
Password: Test@123456
```

### Sample Data
- 10 notes per subject
- 5 quizzes (2 MDCAT, 3 MBBS)
- 50 registered students
- 100 quiz results
- 20 survey responses
