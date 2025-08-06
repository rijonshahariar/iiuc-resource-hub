# IIUC Resource Backend

Node.js + Express.js backend for the IIUC Resource Checkout and Monitoring System.

## Features

- Firebase Firestore integration for data persistence
- Firebase Authentication for user management
- RESTful API endpoints for resource management
- Real-time notifications with Socket.io
- Email notifications with Nodemailer
- JWT token validation
- Role-based access control
- Request approval workflow

## Setup Instructions

### 1. Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Firebase project with Firestore and Authentication enabled

### 2. Installation

```bash
cd backend
npm install
```

### 3. Firebase Configuration

1. Create a Firebase project at https://console.firebase.google.com
2. Enable Firestore Database
3. Enable Authentication with Google provider
4. Go to Project Settings > Service Accounts
5. Generate a new private key and download the JSON file
6. Rename the file to `firebase-service-account.json` and place it in the `config/` directory

### 4. Environment Variables

Create a `.env` file in the backend directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:8080

# Email Configuration (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
```

### 5. Firebase Security Rules

Add these Firestore security rules in the Firebase Console:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own profile
    match /profiles/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // All authenticated users can read resources
    match /resources/{resourceId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Users can read/write their own requests
    match /requests/{requestId} {
      allow read, write: if request.auth != null && 
        (resource.data.userId == request.auth.uid || 
         get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.role == 'admin');
    }
    
    // Admins can read/write everything
    match /{document=**} {
      allow read, write: if request.auth != null && 
        get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

### 6. Running the Server

```bash
# Development mode with hot reload
npm run dev

# Production mode
npm start
```

The server will start on http://localhost:5000

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration  
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile

### Resources
- `GET /api/resources` - Get all resources
- `POST /api/resources` - Create new resource (admin only)
- `GET /api/resources/:id` - Get specific resource
- `PUT /api/resources/:id` - Update resource (admin only)
- `DELETE /api/resources/:id` - Delete resource (admin only)

### Requests
- `GET /api/requests` - Get user requests (or all if admin)
- `POST /api/requests` - Create new request
- `GET /api/requests/:id` - Get specific request
- `PUT /api/requests/:id/approve` - Approve request (admin only)
- `PUT /api/requests/:id/deny` - Deny request (admin only)
- `PUT /api/requests/:id/checkout` - Checkout resource (admin only)
- `PUT /api/requests/:id/return` - Return resource (admin only)

### Notifications
- `GET /api/notifications` - Get user notifications
- `POST /api/notifications` - Send notification (admin only)
- `PUT /api/notifications/:id/read` - Mark notification as read

### Analytics (Admin only)
- `GET /api/analytics/overview` - Get system overview
- `GET /api/analytics/usage` - Get usage statistics
- `GET /api/analytics/export` - Export data as CSV

## Project Structure

```
backend/
├── src/
│   ├── controllers/        # Request handlers
│   ├── middleware/         # Authentication & validation
│   ├── models/            # Data models and schemas
│   ├── routes/            # API route definitions
│   ├── services/          # Business logic
│   ├── utils/             # Helper functions
│   └── app.js             # Express app configuration
├── config/
│   ├── firebase.js        # Firebase configuration
│   └── database.js        # Database connection
├── .env                   # Environment variables
├── package.json
└── server.js              # Server entry point
```

## WebSocket Events

The server supports real-time notifications via Socket.io:

- `connection` - Client connects
- `join` - Join user-specific room
- `notification` - Receive notifications
- `request_update` - Real-time request status updates
- `resource_update` - Real-time resource availability updates

## Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## Deployment

### Using PM2 (Recommended)

```bash
# Install PM2 globally
npm install -g pm2

# Start the application
pm2 start ecosystem.config.js

# View logs
pm2 logs

# Monitor
pm2 monit
```

### Using Docker

```bash
# Build image
docker build -t iiuc-resource-backend .

# Run container
docker run -p 5000:5000 --env-file .env iiuc-resource-backend
```

## Security Considerations

1. **Environment Variables**: Never commit `.env` files or Firebase service account keys
2. **CORS**: Configure appropriate CORS settings for production
3. **Rate Limiting**: Implement rate limiting for API endpoints
4. **Input Validation**: All inputs are validated using Joi schemas
5. **Authentication**: JWT tokens are required for all protected routes
6. **Role-based Access**: Admin-only endpoints are properly protected

## Monitoring and Logging

- Winston for structured logging
- Morgan for HTTP request logging
- Health check endpoint at `/health`
- Metrics collection for performance monitoring

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This project is licensed under the MIT License.