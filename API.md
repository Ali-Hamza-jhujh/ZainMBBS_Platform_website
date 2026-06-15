# MedPrep Pakistan - API Documentation

## Base URL

```
Development: http://localhost:5000/api
Production: https://your-domain.com/api
```

## Authentication

Most endpoints require authentication. Include JWT token in request headers:

```
Authorization: Bearer <your_jwt_token>
```

---

## Authentication Endpoints

### Register User

**POST** `/auth/register`

Register a new student account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123",
  "confirmPassword": "Password123",
  "role": "mdcat",
  "mbbsYear": 1
}
```

**Response:**
```json
{
  "success": true,
  "message": "Registration successful!",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "mdcat"
  }
}
```

---

### Login

**POST** `/auth/login`

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "Password123",
  "role": "mdcat"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "mdcat"
  }
}
```

---

## Notes Endpoints

### Get All Notes

**GET** `/notes?category=mdcat&subject=Biology&page=1&limit=20`

**Response:**
```json
{
  "success": true,
  "count": 15,
  "total": 45,
  "notes": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Cell Biology Notes",
      "subject": "Biology",
      "category": "mdcat",
      "fileUrl": "https://res.cloudinary.com/..."
    }
  ]
}
```

---

## Quiz Endpoints

### Submit Quiz

**POST** `/quizzes/:id/submit`

**Request Body:**
```json
{
  "answers": [1, 0, 2, 3, 1]
}
```

**Response:**
```json
{
  "success": true,
  "result": {
    "score": 80,
    "correctAnswers": 4,
    "wrongAnswers": 1,
    "rank": 15
  }
}
```

---

## Rate Limits

- **General API:** 100 requests per 15 minutes
- **Auth Endpoints:** 5 requests per 15 minutes