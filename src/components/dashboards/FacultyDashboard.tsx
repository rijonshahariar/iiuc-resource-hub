import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { useToast } from '@/hooks/use-toast';
import { useResources } from '@/hooks/useResources';
import { useRequests } from '@/hooks/useRequests';
import { BookOpen, Clock, CheckCircle, XCircle, Calendar, Users, Award, Plus } from 'lucide-react';
import { ResourceRequest } from '@/types/Resource';
import ResourceCatalog from '../ResourceCatalog';

const FacultyDashboard: React.FC = () => {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const { toast } = useToast();
  const { resources } = useResources();
  const { requests, createRequest, returnRequest, fetchRequests } = useRequests();
  const [showCatalog, setShowCatalog] = useState(false);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [newRequest, setNewRequest] = useState({
    resourceId: '',
    purpose: '',
    startDate: '',
    endDate: '',
    quantity: 1
  });

  // Fetch faculty requests on mount
  useEffect(() => {
    if (user) {
      fetchRequests(user.email);
    }
  }, [user, fetchRequests]);

  // Handle creating a new resource request with auto-approval and 1-week limit
  const handleCreateRequest = async () => {
    if (!user || !newRequest.resourceId || !newRequest.purpose || !newRequest.startDate || !newRequest.quantity) {
      toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }
    const startDate = new Date(newRequest.startDate);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 7); // 1-week limit
    if (endDate < startDate) {
      toast({ title: 'Error', description: 'End date must be after start date', variant: 'destructive' });
      return;
    }
    try {
      const resource = resources.find(r => r.id === newRequest.resourceId);
      if (!resource) {
        toast({ title: 'Error', description: 'Selected resource not found', variant: 'destructive' });
        return;
      }
      await createRequest({
        resourceId: newRequest.resourceId,
        resourceName: resource.name,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        purpose: newRequest.purpose,
        startDate,
        endDate,
        quantity: newRequest.quantity
      });
      setNewRequest({ resourceId: '', purpose: '', startDate: '', endDate: '', quantity: 1 });
      setRequestDialogOpen(false);
      addNotification({
        title: 'Request Approved',
        message: `Your request for ${resource.name} has been automatically approved.`,
        type: 'success'
      });
      toast({ title: 'Success', description: 'Request submitted and auto-approved', variant: 'success' });
      fetchRequests(user.email);
    } catch (error) {
      console.error('Error creating request:', error);
      toast({ title: 'Error', description: 'Failed to submit request', variant: 'destructive' });
    }
  };

  // Handle requesting a return
  const handleReturnRequest = async (request: ResourceRequest) => {
    try {
      await returnRequest(request.id);
      toast({ title: 'Success', description: `Return requested for ${request.resourceName}`, variant: 'success' });
      fetchRequests(user?.email);
    } catch (error) {
      console.error('Error requesting return:', error);
      toast({ title: 'Error', description: 'Failed to request return', variant: 'destructive' });
    }
  };

  // Status color mapping
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'success';
      case 'checked-out': return 'info';
      case 'pending': return 'warning';
      case 'denied': return 'destructive';
      case 'returned': return 'secondary';
      case 'overdue': return 'destructive';
      default: return 'outline';
    }
  };

  // Status icon mapping
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="w-4 h-4" />;
      case 'checked-out': return <Clock className="w-4 h-4" />;
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'denied': return <XCircle className="w-4 h-4" />;
      case 'returned': return <CheckCircle className="w-4 h-4" />;
      case 'overdue': return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  // Calculate stats for analytics
  const stats = {
    totalRequests: requests.length,
    approvedRequests: requests.filter(r => ['approved', 'checked-out', 'returned'].includes(r.status)).length,
    pendingRequests: requests.filter(r => r.status === 'pending').length,
    checkedOutItems: requests.filter(r => r.status === 'checked-out').length,
    overdueItems: requests.filter(r => r.status === 'overdue').length
  };

  // Render ResourceCatalog if showCatalog is true
  if (showCatalog) {
    return <ResourceCatalog onBack={() => setShowCatalog(false)} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Welcome Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Welcome back, {user?.name}!</h1>
          <p className="text-muted-foreground">Access teaching resources and manage your equipment requests.</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalRequests}</div>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <CheckCircle className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{stats.approvedRequests}</div>
              <Progress value={stats.totalRequests ? (stats.approvedRequests / stats.totalRequests) * 100 : 0} className="mt-2" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Priority Access</CardTitle>
              <Award className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">High</div>
              <p className="text-xs text-muted-foreground">Faculty privileges</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Checked Out</CardTitle>
              <Users className="h-4 w-4 text-info" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-info">{stats.checkedOutItems}</div>
              <p className="text-xs text-muted-foreground">Currently using</p>
            </CardContent>
          </Card>
        </div>

        {/* Faculty Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Faculty Resources</CardTitle>
            <CardDescription>Priority access to teaching and research equipment</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="hero" size="lg">
                    <Plus className="w-4 h-4 mr-2" />
                    Request Resource
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Request Resource</DialogTitle>
                    <DialogDescription>Submit a request to borrow a resource (auto-approved for faculty).</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">Resource *</label>
                      <Select value={newRequest.resourceId} onValueChange={(value) => setNewRequest(prev => ({ ...prev, resourceId: value }))}>
                        <SelectTrigger><SelectValue placeholder="Select a resource" /></SelectTrigger>
                        <SelectContent>
                          {resources.map(resource => (
                            <SelectItem key={resource.id} value={resource.id}>{resource.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Purpose *</label>
                      <Textarea
                        placeholder="e.g., Database Systems Lecture"
                        value={newRequest.purpose}
                        onChange={(e) => setNewRequest(prev => ({ ...prev, purpose: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Start Date *</label>
                      <Input
                        type="date"
                        value={newRequest.startDate}
                        onChange={(e) => setNewRequest(prev => ({ ...prev, startDate: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Quantity *</label>
                      <Input
                        type="number"
                        min="1"
                        value={newRequest.quantity}
                        onChange={(e) => setNewRequest(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleCreateRequest} className="flex-1" variant="hero">Submit Request</Button>
                      <Button variant="outline" onClick={() => setRequestDialogOpen(false)} className="flex-1">Cancel</Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              <Button onClick={() => setShowCatalog(true)} variant="outline" size="lg">
                <BookOpen className="w-4 h-4 mr-2" />
                Browse Equipment
              </Button>
              <Button variant="outline" size="lg">
                <Calendar className="w-4 h-4 mr-2" />
                Teaching Schedule
              </Button>
              <Button variant="outline" size="lg">
                <Users className="w-4 h-4 mr-2" />
                Research Projects
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Current Reservations */}
        <Card>
          <CardHeader>
            <CardTitle>Current Reservations</CardTitle>
            <CardDescription>Your active and upcoming equipment reservations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {requests.map((request) => (
                <div key={request.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent transition-colors">
                  <div className="flex items-center space-x-4">
                    {getStatusIcon(request.status)}
                    <div>
                      <h4 className="font-medium">{request.resourceName}</h4>
                      <p className="text-sm text-muted-foreground">{request.purpose}</p>
                      <p className="text-xs text-muted-foreground">
                        {request.startDate.toLocaleDateString()} - {request.endDate.toLocaleDateString()}
                      </p>
                      {request.status === 'overdue' && (
                        <p className="text-xs text-destructive">Overdue!</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                  {request.endDate < new Date() && request.status === "checked-out" && (
                  <Badge variant={getStatusColor("overdue")}>OVERDUE!</Badge>
                )}
                    <Badge variant={getStatusColor(request.status)}>
                      {request.status.replace('-', ' ').toUpperCase()}
                    </Badge>
                    {/* {request.status === 'checked-out' && (
                      <Button size="sm" variant="outline" onClick={() => handleReturnRequest(request)}>
                        Request Return
                      </Button>
                    )} */}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Teaching and Research Resources */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Teaching Equipment</CardTitle>
              <CardDescription>Commonly used classroom resources</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {resources.filter(r => ['projector', 'microphone'].includes(r.type)).slice(0, 4).map((resource) => (
                  <div key={resource.id} className="flex justify-between items-center">
                    <span className="text-sm">{resource.name}</span>
                    <Badge variant={resource.available === 0 ? 'destructive' : resource.available < 3 ? 'warning' : 'success'}>
                      {resource.available === 0 ? 'Unavailable' : resource.available < 3 ? 'Limited' : 'Available'}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Research Equipment</CardTitle>
              <CardDescription>Specialized equipment for research work</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {resources.filter(r => ['laptop', 'camera', 'tablet'].includes(r.type)).slice(0, 4).map((resource) => (
                  <div key={resource.id} className="flex justify-between items-center">
                    <span className="text-sm">{resource.name}</span>
                    <Badge variant={resource.available === 0 ? 'destructive' : resource.available < 3 ? 'warning' : 'success'}>
                      {resource.available === 0 ? 'Unavailable' : resource.available < 3 ? 'Limited' : 'Available'}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default FacultyDashboard;