# Firebase Setup Guide

## Prerequisites

1. Node.js (v16 or higher)
2. Firebase project with Firestore enabled
3. Firebase service account key

## Backend Setup

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Environment variables:**
   Create a `.env` file in the backend directory:
   ```
   FIREBASE_PROJECT_ID=your-firebase-project-id
   NODE_ENV=development
   PORT=5000
   ```

3. **Firebase service account:**
   - Download your Firebase service account key from Firebase Console
   - Place it in `backend/iiuc-resource-firebase-adminsdk-fbsvc-f7eecd2cbf.json`
   - Make sure this file is in `.gitignore`

4. **Start the backend server:**
   ```bash
   npm start
   ```

## Frontend Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Environment variables:**
   Create a `.env.local` file in the root directory:
   ```
   VITE_API_URL=https://iiuc-resource-backend-production.up.railway.app
   ```

3. **Start the frontend:**
   ```bash
   npm run dev
   ```

## Firebase Console Setup

1. **Enable Authentication:**
   - Go to Firebase Console > Authentication
   - Enable Google Sign-in provider
   - Add your domain to authorized domains

2. **Enable Firestore:**
   - Go to Firebase Console > Firestore Database
   - Create database in production mode
   - Set up security rules

3. **Firestore Security Rules:**
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // Allow authenticated users to read their own data
       match /profiles/{userId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
       
       // Allow admins to access all resources
       match /resources/{resourceId} {
         allow read: if request.auth != null;
         allow write: if request.auth != null && 
           get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.role == 'admin';
       }
       
       // Allow users to read/write their own requests
       match /requests/{requestId} {
         allow read, write: if request.auth != null && 
           (resource.data.userId == request.auth.uid || 
            get(/databases/$(database)/documents/profiles/$(request.auth.uid)).data.role == 'admin');
       }
     }
   }
   ```

## Testing the Integration

1. **Start both servers:**
   ```bash
   # Terminal 1 - Backend
   cd backend && npm start
   
   # Terminal 2 - Frontend
   npm run dev
   ```

2. **Test authentication:**
   - Open the frontend in your browser
   - Try logging in with a Google account
   - Verify that the user profile is created in Firestore

3. **Test resource management:**
   - Login as an admin user
   - Try creating a new resource
   - Verify it appears in the Firestore database

4. **Test request workflow:**
   - Login as a regular user
   - Submit a resource request
   - Login as admin and approve/deny the request
   - Verify the status changes in Firestore

## Troubleshooting

### Common Issues

1. **CORS errors:**
   - Make sure the backend CORS configuration includes your frontend URL
   - Check that the frontend is running on the correct port

2. **Authentication errors:**
   - Verify Firebase configuration in both frontend and backend
   - Check that the service account key is valid
   - Ensure the Firebase project ID is correct

3. **Firestore permission errors:**
   - Check Firestore security rules
   - Verify that users have the correct roles
   - Make sure the collections exist

4. **API connection errors:**
   - Verify the API URL in the frontend environment
   - Check that the backend server is running
   - Ensure the port numbers match

### Debug Mode

Enable debug logging by setting:
```
NODE_ENV=development
```

This will show detailed Firebase and API logs.

## Production Deployment

1. **Environment variables:**
   - Set production Firebase project ID
   - Configure production API URL
   - Set up proper CORS origins

2. **Security:**
   - Review and update Firestore security rules
   - Configure proper authentication providers
   - Set up monitoring and alerts

3. **Performance:**
   - Set up Firestore indexes for queries
   - Configure caching strategies
   - Monitor API response times 