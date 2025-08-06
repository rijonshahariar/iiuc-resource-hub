export interface Resource {
  id: string;
  name: string;
  type: 'projector' | 'laptop' | 'camera' | 'microphone' | 'tablet' | 'other';
  description: string;
  quantity: number;
  available: number;
  location: string;
  imageUrl?: string;
  specifications?: string;
  condition: 'excellent' | 'good' | 'fair' | 'needs-repair';
  lastMaintenance?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ResourceRequest {
  id: string;
  resourceId: string;
  resourceName: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: 'student' | 'faculty';
  purpose: string;
  startDate: Date;
  endDate: Date;
  quantity: number;
  status: 'pending' | 'approved' | 'denied' | 'checked-out' | 'returned' | 'overdue';
  approvedBy?: string;
  approvedAt?: Date;
  deniedReason?: string;
  checkedOutAt?: Date;
  returnedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotifyRequest {
  id: string;
  resourceId: string;
  resourceName: string;
  userId: string;
  userEmail: string;
  createdAt: Date;
}

export interface UsageAnalytics {
  totalRequests: number;
  approvedRequests: number;
  deniedRequests: number;
  overdueItems: number;
  mostRequestedResources: Array<{
    resourceId: string;
    resourceName: string;
    requestCount: number;
  }>;
  requestsByMonth: Array<{
    month: string;
    count: number;
  }>;
  userActivityByRole: {
    student: number;
    faculty: number;
  };
}