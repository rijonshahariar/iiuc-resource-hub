# Firebase Database Integration

This document explains how Firebase Firestore database is integrated from backend to frontend in the Campus Checkout Buddy project.

## Backend Integration

### 1. Firebase Configuration (`backend/src/config/firebase.js`)
- Initializes Firebase Admin SDK
- Provides utility functions for Firestore operations
- Manages database and auth instances
- Includes helper functions for timestamps and batch operations

### 2. Server Setup (`backend/server.js`)
- Uses Firebase Admin SDK for server-side operations
- Implements authentication middleware with Firebase Auth
- Provides RESTful API endpoints for:
  - Resources (CRUD operations)
  - Requests (CRUD operations)
  - Analytics
  - Notifications

### 3. Authentication Middleware
- `protect`: Verifies Firebase ID tokens
- `adminRequired`: Ensures admin access
- `facultyOrAdminRequired`: Allows faculty and admin access
- `ownerOrAdminRequired`: Allows resource owners or admins

## Frontend Integration

### 1. Firebase Client (`src/lib/firebase.ts`)
- Initializes Firebase client SDK
- Handles authentication (Google Sign-in, Anonymous)
- Provides auth state management
- Validates email domains for IIUC users

### 2. API Service (`src/lib/api.ts`)
- Axios instance with Firebase token interceptor
- Automatically adds Firebase ID tokens to requests
- Handles API communication with backend
- Provides typed API functions

### 3. Custom Hooks

#### `useResources` (`src/hooks/useResources.ts`)
- Manages resource state and operations
- Handles CRUD operations for resources
- Provides filtering and search capabilities
- Integrates with Firebase backend

#### `useRequests` (`src/hooks/useRequests.ts`)
- Manages request state and operations
- Handles request lifecycle (create, approve, deny, return)
- Provides status-based filtering
- Integrates with Firebase backend

### 4. Context Integration
- `AuthContext`: Manages user authentication state
- Integrates with Firebase Auth
- Provides user role-based access control

## Database Collections

### 1. `profiles` (Users)
- User profiles with roles and permissions
- Linked to Firebase Auth UIDs

### 2. `resources` (Equipment)
- Available equipment and resources
- Includes availability, location, specifications

### 3. `requests` (Checkout Requests)
- Resource checkout requests
- Includes status tracking and approval workflow

### 4. `notifications` (System Notifications)
- User notifications and alerts
- Real-time updates via Socket.io

### 5. `notify_requests` (Availability Notifications)
- User requests for availability notifications
- When resources become available

### 6. `analytics` (Usage Analytics)
- System usage statistics
- Request patterns and trends

## API Endpoints

### Resources
- `GET /api/resources` - Get all resources
- `POST /api/resources` - Create new resource (Admin only)
- `PUT /api/resources/:id` - Update resource (Admin only)
- `DELETE /api/resources/:id` - Delete resource (Admin only)

### Requests
- `GET /api/requests` - Get user's requests (or all if admin)
- `POST /api/requests` - Create new request
- `PATCH /api/requests/:id` - Update request status

### Analytics
- `GET /api/analytics/overview` - Get system analytics (Admin only)

## Security Features

1. **Firebase Authentication**: All requests require valid Firebase ID tokens
2. **Role-based Access**: Different endpoints require different user roles
3. **Resource Ownership**: Users can only access their own resources/requests
4. **Admin Privileges**: Admins have full access to all operations

## Real-time Features

1. **Socket.io Integration**: Real-time notifications for admins
2. **Live Updates**: Request status changes are broadcast to relevant users
3. **Admin Notifications**: New requests trigger immediate admin notifications

## Environment Setup

### Backend
```bash
# Required environment variables
FIREBASE_PROJECT_ID=your-project-id
NODE_ENV=development
PORT=5000
```

### Frontend
```bash
# Create .env.local file
VITE_API_URL=https://iiuc-resource-backend-production.up.railway.app
```

## Usage Examples

### Creating a Resource (Admin)
```typescript
const { createResource } = useResources();

await createResource({
  name: 'Epson Projector',
  type: 'projector',
  description: 'High-definition projector',
  quantity: 5,
  location: 'Room 201',
  specifications: '3000 Lumens',
  condition: 'excellent'
});
```

### Submitting a Request (User)
```typescript
const { createRequest } = useRequests();

await createRequest({
  resourceId: 'proj1',
  resourceName: 'Epson Projector',
  purpose: 'Class presentation',
  startDate: new Date('2024-08-20'),
  endDate: new Date('2024-08-22'),
  quantity: 1
});
```

### Approving a Request (Admin)
```typescript
const { approveRequest } = useRequests();

await approveRequest(requestId, adminUserId);
```

## Error Handling

- All API calls include proper error handling
- Firebase errors are caught and handled gracefully
- User-friendly error messages are displayed
- Network errors trigger retry mechanisms

## Performance Considerations

1. **Firestore Indexing**: Proper indexes for queries
2. **Batch Operations**: Use Firestore batch operations for multiple updates
3. **Pagination**: Implement pagination for large datasets
4. **Caching**: Client-side caching for frequently accessed data

## Testing

- Backend tests should mock Firebase services
- Frontend tests should mock API calls
- Integration tests should use Firebase emulators
- E2E tests should use test Firebase project 