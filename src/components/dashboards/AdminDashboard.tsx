import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { useToast } from '@/hooks/use-toast';
import { useResources } from '@/hooks/useResources';
import { useRequests } from '@/hooks/useRequests';
import { useUsers } from '@/hooks/useUsers';
import { Users, Package, Clock, CheckCircle, XCircle, TrendingUp, AlertTriangle, Plus, Edit, Download, Send } from 'lucide-react';
import { Resource, ResourceRequest, UsageAnalytics } from '@/types/Resource';

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const { toast } = useToast();
  const { resources, createResource, updateResource, loading: resourcesLoading, fetchResources } = useResources();
  const { requests, approveRequest, denyRequest, checkoutRequest, returnRequest, loading: requestsLoading, fetchRequests } = useRequests();
  const { users, createUser, fetchUsers, loading: usersLoading } = useUsers();
  const [analytics, setAnalytics] = useState<UsageAnalytics | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<ResourceRequest | null>(null);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [addResourceDialogOpen, setAddResourceDialogOpen] = useState(false);
  const [editResourceDialogOpen, setEditResourceDialogOpen] = useState(false);
  const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [denyReason, setDenyReason] = useState('');
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [searchEmail, setSearchEmail] = useState('');

  const [newResource, setNewResource] = useState({
    name: '',
    type: 'projector' as Resource['type'],
    description: '',
    quantity: 1,
    location: '',
    specifications: '',
    condition: 'excellent' as Resource['condition']
  });

  const [editResource, setEditResource] = useState({
    name: '',
    type: 'projector' as Resource['type'],
    description: '',
    quantity: 1,
    location: '',
    specifications: '',
    condition: 'excellent' as Resource['condition']
  });

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student' as 'student' | 'faculty' | 'admin'
  });

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await fetch('https://iiuc-resource-backend-production.up.railway.app/analytics');
        const data = await response.json();
        setAnalytics({
          ...data,
          requestsByMonth: data.requestsByMonth.map(item => ({
            ...item,
            count: parseInt(item.count)
          }))
        });
      } catch (error) {
        console.error('Error fetching analytics:', error);
        toast({ title: 'Error', description: 'Failed to load analytics', variant: 'destructive' });
      }
    };
    fetchAnalytics();
  }, [requests, toast]);

  const handleRequestAction = async (action: 'approve' | 'deny') => {
    if (!selectedRequest || !user) return;
    try {
      if (action === 'approve') {
        await approveRequest(selectedRequest.id, user.id);
        addNotification({
          title: 'Request Approved',
          message: `Your request for ${selectedRequest.resourceName} has been approved.`,
          type: 'success'
        });
      } else {
        await denyRequest(selectedRequest.id, denyReason || 'Request denied');
        addNotification({
          title: 'Request Denied',
          message: `Your request for ${selectedRequest.resourceName} has been denied: ${denyReason || 'No reason provided'}.`,
          type: 'warning'
        });
      }
      setActionDialogOpen(false);
      setSelectedRequest(null);
      setDenyReason('');
      fetchRequests();
    } catch (error) {
      console.error('Error handling request action:', error);
      toast({ title: 'Error', description: 'Failed to process request', variant: 'destructive' });
    }
  };

  const handleAddResource = async () => {
    if (!newResource.name || !newResource.description || !newResource.quantity || !newResource.location) {
      toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }
    try {
      await createResource(newResource);
      setNewResource({
        name: '',
        type: 'projector',
        description: '',
        quantity: 1,
        location: '',
        specifications: '',
        condition: 'excellent'
      });
      setAddResourceDialogOpen(false);
      toast({ title: 'Success', description: 'Resource added successfully', variant: 'success' });
      await fetchResources();
    } catch (error) {
      console.error('Error adding resource:', error);
      toast({ title: 'Error', description: 'Failed to add resource', variant: 'destructive' });
    }
  };

  const handleEditResource = async () => {
    if (!selectedResource || !editResource.name || !editResource.description || !editResource.location) {
      toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }
    if (editResource.quantity < (selectedResource.quantity - selectedResource.available)) {
      toast({ 
        title: 'Error', 
        description: 'Cannot reduce quantity below the number of items currently checked out', 
        variant: 'destructive' 
      });
      return;
    }
    try {
      await updateResource(selectedResource.id, editResource);
      setEditResourceDialogOpen(false);
      setSelectedResource(null);
      setEditResource({
        name: '',
        type: 'projector',
        description: '',
        quantity: 0,
        location: '',
        specifications: '',
        condition: 'excellent'
      });
      toast({ title: 'Success', description: 'Resource updated successfully', variant: 'success' });
      await fetchResources();
    } catch (error: any) {
      console.error('Error updating resource:', error);
      toast({ title: 'Error', description: error.message || 'Failed to update resource', variant: 'destructive' });
    }
  };

  const handleAddUser = async () => {
    if (!newUser.name || !newUser.email || !newUser.password || !newUser.role) {
      toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }
    try {
      await createUser(newUser);
      setNewUser({ name: '', email: '', password: '', role: 'student' });
      setAddUserDialogOpen(false);
      toast({ title: 'Success', description: 'User added successfully', variant: 'success' });
    } catch (error) {
      console.error('Error adding user:', error);
      toast({ title: 'Error', description: 'Failed to add user', variant: 'destructive' });
    }
  };

  const sendOverdueNotification = (request: ResourceRequest) => {
    addNotification({
      title: 'Overdue Item Reminder',
      message: `Please return ${request.resourceName} - it was due on ${request.endDate.toLocaleDateString()}`,
      type: 'warning'
    });
    toast({ title: 'Reminder Sent', description: `Overdue notification sent to ${request.userName}` });
  };

  const confirmCheckout = async (request: ResourceRequest) => {
    try {
      await checkoutRequest(request.id);
      toast({ title: 'Success', description: `Checkout confirmed for ${request.resourceName}`, variant: 'success' });
      fetchRequests();
    } catch (error) {
      console.error('Error confirming checkout:', error);
      toast({ title: 'Error', description: 'Failed to confirm checkout', variant: 'destructive' });
    }
  };

  const confirmReturn = async (request: ResourceRequest) => {
    try {
      await returnRequest(request.id);
      toast({ title: 'Success', description: `Return confirmed for ${request.resourceName}`, variant: 'success' });
      fetchRequests();
    } catch (error) {
      console.error('Error confirming return:', error);
      toast({ title: 'Error', description: 'Failed to confirm return', variant: 'destructive' });
    }
  };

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

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const overdueRequests = requests.filter(r => r.endDate < new Date() && r.status === 'checked-out');
  const checkedOutRequests = requests.filter(r => r.status === 'checked-out');
  const filteredRequests = requests.filter(r => 
    r.userEmail.toLowerCase().includes(searchEmail.toLowerCase())
  );

  const openEditResourceDialog = (resource: Resource) => {
    setSelectedResource(resource);
    setEditResource({
      name: resource.name,
      type: resource.type,
      description: resource.description,
      quantity: resource.quantity,
      location: resource.location,
      specifications: resource.specifications || '',
      condition: resource.condition
    });
    setEditResourceDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage resources, approve requests, and monitor system usage.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
              <Clock className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">{pendingRequests.length}</div>
              <p className="text-xs text-muted-foreground">Awaiting approval</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Checked Out</CardTitle>
              <Package className="h-4 w-4 text-info" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-info">{checkedOutRequests.length}</div>
              <p className="text-xs text-muted-foreground">Currently in use</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue Items</CardTitle>
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{overdueRequests.length}</div>
              <p className="text-xs text-muted-foreground">Need attention</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Resources</CardTitle>
              <TrendingUp className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{resources.length}</div>
              <p className="text-xs text-muted-foreground">In inventory</p>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="requests">Requests</TabsTrigger>
            <TabsTrigger value="resources">Resources</TabsTrigger>
            {/* <TabsTrigger value="users">Users</TabsTrigger> */}
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Requests Requiring Action</CardTitle>
                <CardDescription>Review and approve resource checkout requests</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {pendingRequests.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No available requests for now.
                    </p>
                  ) : (
                    pendingRequests.slice(0, 5).map((request) => (
                      <div
                        key={request.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="space-y-1">
                          <h4 className="font-medium">{request.resourceName}</h4>
                          <p className="text-sm text-muted-foreground">
                            Requested by {request.userName} ({request.userRole})
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {request.startDate.toLocaleDateString()} -{" "}
                            {request.endDate.toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => {
                              setSelectedRequest(request);
                              setActionDialogOpen(true);
                            }}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setSelectedRequest(request);
                              setActionDialogOpen(true);
                            }}
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Deny
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {requests.filter(r => r.status === 'approved').slice(0, 5).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Approved Requests Ready for Checkout</CardTitle>
                  <CardDescription>Requests that have been approved and are ready to be checked out</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {requests.filter(r => r.status === 'approved').slice(0, 5).map((request) => (
                      <div key={request.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <h4 className="font-medium">{request.resourceName}</h4>
                          <p className="text-sm text-muted-foreground">
                            Requested by {request.userName} ({request.userRole})
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {request.startDate.toLocaleDateString()} - {request.endDate.toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => confirmCheckout(request)}
                          >
                            <Package className="w-4 h-4 mr-1" />
                            Checkout
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

{overdueRequests.length > 0 ? (
  <Card>
    <CardHeader>
      <CardTitle className="text-destructive">Overdue Items</CardTitle>
      <CardDescription>Items that need to be returned</CardDescription>
    </CardHeader>
    <CardContent>
      <div className="space-y-4">
        {overdueRequests.map((request) => (
          <div key={request.id} className="flex items-center justify-between p-4 border border-destructive rounded-lg">
            <div className="space-y-1">
              <h4 className="font-medium">{request.resourceName}</h4>
              <p className="text-sm text-muted-foreground">
                Borrowed by {request.userName}
              </p>
              <p className="text-xs text-destructive">
                Due: {request.endDate.toLocaleDateString()}
              </p>
            </div>
            <div className="flex space-x-2">
              <Button
                size="sm"
                variant="warning"
                onClick={() => sendOverdueNotification(request)}
              >
                <Send className="w-4 h-4 mr-1" />
                Send Reminder
              </Button>
              <Button
                size="sm"
                variant="success"
                onClick={() => confirmReturn(request)}
              >
                <CheckCircle className="w-4 h-4 mr-1" />
                Confirm Return
              </Button>
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
) : (
  <Card>
    <CardHeader>
      <CardTitle className="text-destructive">No overdue items found</CardTitle>
    </CardHeader>
  </Card>
)}
          </TabsContent>

          <TabsContent value="requests" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>All Requests</CardTitle>
                    <CardDescription>Comprehensive view of all resource requests</CardDescription>
                  </div>
                  <div className="w-64">
                    <Input
                      placeholder="Search by user email..."
                      value={searchEmail}
                      onChange={(e) => setSearchEmail(e.target.value)}
                      className="w-full"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredRequests.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No requests found matching the search criteria.
                    </p>
                  ) : (
                    filteredRequests.map((request) => (
                      <div key={request.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <h4 className="font-medium">{request.resourceName}</h4>
                          <p className="text-sm text-muted-foreground">
                            {request.userName} ({request.userEmail})
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {request.purpose}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {request.startDate.toLocaleDateString()} - {request.endDate.toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Badge variant={getStatusColor(request.status)}>
                            {request.status.replace('-', ' ').toUpperCase()}
                          </Badge>
                          {request.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedRequest(request);
                                setActionDialogOpen(true);
                              }}
                            >
                              Review
                            </Button>
                          )}
                          {request.status === 'approved' && (
                            <Button
                              size="sm"
                              variant="success"
                              onClick={() => confirmCheckout(request)}
                            >
                              Checkout
                            </Button>
                          )}
                          {request.status === 'checked-out' && (
                            <Button
                              size="sm"
                              variant="success"
                              onClick={() => confirmReturn(request)}
                            >
                              Confirm Return
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="resources" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Resource Inventory</CardTitle>
                    <CardDescription>Manage available equipment and resources</CardDescription>
                  </div>
                  <Dialog open={addResourceDialogOpen} onOpenChange={setAddResourceDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="hero">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Resource
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New Resource</DialogTitle>
                        <DialogDescription>Add a new resource to the inventory system.</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Resource Name *</label>
                          <Input
                            placeholder="e.g., Epson PowerLite Projector"
                            value={newResource.name}
                            onChange={(e) => setNewResource(prev => ({ ...prev, name: e.target.value }))}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Type *</label>
                          <Select value={newResource.type} onValueChange={(value: Resource['type']) => 
                            setNewResource(prev => ({ ...prev, type: value }))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="projector">Projector</SelectItem>
                              <SelectItem value="laptop">Laptop</SelectItem>
                              <SelectItem value="camera">Camera</SelectItem>
                              <SelectItem value="microphone">Microphone</SelectItem>
                              <SelectItem value="tablet">Tablet</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Description *</label>
                          <Textarea
                            placeholder="Brief description of the resource..."
                            value={newResource.description}
                            onChange={(e) => setNewResource(prev => ({ ...prev, description: e.target.value }))}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium">Quantity *</label>
                            <Input
                              type="number"
                              min="1"
                              value={newResource.quantity}
                              onChange={(e) => setNewResource(prev => ({ ...prev, quantity: parseInt(e.target.value) }))}
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium">Condition</label>
                            <Select value={newResource.condition} onValueChange={(value: Resource['condition']) => 
                              setNewResource(prev => ({ ...prev, condition: value }))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="excellent">Excellent</SelectItem>
                                <SelectItem value="good">Good</SelectItem>
                                <SelectItem value="fair">Fair</SelectItem>
                                <SelectItem value="needs-repair">Needs Repair</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Location *</label>
                          <Input
                            placeholder="e.g., Room 201 Equipment Center"
                            value={newResource.location}
                            onChange={(e) => setNewResource(prev => ({ ...prev, location: e.target.value }))}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Specifications</label>
                          <Textarea
                            placeholder="Technical specifications and features..."
                            value={newResource.specifications}
                            onChange={(e) => setNewResource(prev => ({ ...prev, specifications: e.target.value }))}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={handleAddResource} className="flex-1" variant="hero">Add Resource</Button>
                          <Button variant="outline" onClick={() => setAddResourceDialogOpen(false)} className="flex-1">Cancel</Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {resourcesLoading ? (
                    <div className="text-center py-8">Loading resources...</div>
                  ) : resources.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No resources added yet. Click "Add Resource" to get started.
                    </div>
                  ) : (
                    resources.map((resource) => (
                      <div key={resource.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <h4 className="font-medium">{resource.name}</h4>
                          <p className="text-sm text-muted-foreground">{resource.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {resource.available} of {resource.quantity} available • {resource.location}
                          </p>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Badge variant={resource.available === 0 ? 'destructive' : 'success'}>
                            {resource.available === 0 ? 'Out of Stock' : 'Available'}
                          </Badge>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => openEditResourceDialog(resource)}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>User Management</CardTitle>
                    <CardDescription>Manage system users and their roles</CardDescription>
                  </div>
                  <Dialog open={addUserDialogOpen} onOpenChange={setAddUserDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="hero">
                        <Users className="w-4 h-4 mr-2" />
                        Add User
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New User</DialogTitle>
                        <DialogDescription>Create a new user account with email and password.</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Full Name *</label>
                          <Input
                            placeholder="e.g., John Doe"
                            value={newUser.name}
                            onChange={(e) => setNewUser(prev => ({ ...prev, name: e.target.value }))}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Email *</label>
                          <Input
                            type="email"
                            placeholder="e.g., john.doe@iiuc.ac.bd"
                            value={newUser.email}
                            onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Password *</label>
                          <Input
                            type="password"
                            placeholder="Enter password"
                            value={newUser.password}
                            onChange={(e) => setNewUser(prev => ({ ...prev, password: e.target.value }))}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Role *</label>
                          <Select value={newUser.role} onValueChange={(value: 'student' | 'faculty' | 'admin') => 
                            setNewUser(prev => ({ ...prev, role: value }))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="student">Student</SelectItem>
                              <SelectItem value="faculty">Faculty</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={handleAddUser} className="flex-1" variant="hero">Create User</Button>
                          <Button variant="outline" onClick={() => setAddUserDialogOpen(false)} className="flex-1">Cancel</Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {usersLoading ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                      <p className="text-sm text-muted-foreground mt-2">Loading users...</p>
                    </div>
                  ) : users.length === 0 ? (
                    <div className="text-center py-8">
                      <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No users found</p>
                    </div>
                  ) : (
                    users.map((user) => (
                      <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <h4 className="font-medium">{user.name}</h4>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                          <p className="text-xs text-muted-foreground">Username: {user.username}</p>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Badge variant={user.role === 'admin' ? 'destructive' : user.role === 'faculty' ? 'warning' : 'secondary'}>
                            {user.role.toUpperCase()}
                          </Badge>
                          {user.createdAt && (
                            <p className="text-xs text-muted-foreground">
                              Created: {user.createdAt.toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent> */}

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Request Statistics</CardTitle>
                  <CardDescription>Overview of request approvals</CardDescription>
                </CardHeader>
                <CardContent>
                  {analytics && (
                    <div className="space-y-4">
                      <div className="flex justify-between">
                        <span>Total Requests:</span>
                        <span className="font-bold">{analytics.totalRequests}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Approved:</span>
                        <span className="font-bold text-success">{analytics.approvedRequests}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Denied:</span>
                        <span className="font-bold text-destructive">{analytics.deniedRequests}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Approval Rate:</span>
                        <span className="font-bold">
                          {analytics.totalRequests ? Math.round((analytics.approvedRequests / analytics.totalRequests) * 100) : 0}%
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>User Activity</CardTitle>
                  <CardDescription>Requests by user role</CardDescription>
                </CardHeader>
                <CardContent>
                  {analytics && (
                    <div className="space-y-4">
                      <div className="flex justify-between">
                        <span>Student Requests:</span>
                        <span className="font-bold">{analytics.userActivityByRole.student}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Faculty Requests:</span>
                        <span className="font-bold">{analytics.userActivityByRole.faculty}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Admin Requests:</span>
                        <span className="font-bold">{analytics.userActivityByRole.admin}</span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Export Reports</CardTitle>
                    <CardDescription>Download usage reports and analytics</CardDescription>
                  </div>
                  <Button variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Export CSV
                  </Button>
                </div>
              </CardHeader>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Review Request</DialogTitle>
              <DialogDescription>
                {selectedRequest && `Review ${selectedRequest.userName}'s request for ${selectedRequest.resourceName}`}
              </DialogDescription>
            </DialogHeader>
            {selectedRequest && (
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium">Request Details</h4>
                  <p className="text-sm text-muted-foreground">Purpose: {selectedRequest.purpose}</p>
                  <p className="text-sm text-muted-foreground">
                    Duration: {selectedRequest.startDate.toLocaleDateString()} - {selectedRequest.endDate.toLocaleDateString()}
                  </p>
                  <p className="text-sm text-muted-foreground">Quantity: {selectedRequest.quantity}</p>
                </div>
                {selectedRequest.status === 'pending' && (
                  <div>
                    <label className="text-sm font-medium">Deny Reason (optional)</label>
                    <Textarea
                      placeholder="Enter reason for denial..."
                      value={denyReason}
                      onChange={(e) => setDenyReason(e.target.value)}
                    />
                  </div>
                )}
                <div className="flex gap-2">
                  <Button 
                    onClick={() => handleRequestAction('approve')}
                    className="flex-1"
                    variant="success"
                    disabled={selectedRequest.status !== 'pending'}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve Request
                  </Button>
                  <Button 
                    onClick={() => handleRequestAction('deny')}
                    className="flex-1"
                    variant="destructive"
                    disabled={selectedRequest.status !== 'pending'}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Deny Request
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={editResourceDialogOpen} onOpenChange={setEditResourceDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Resource</DialogTitle>
              <DialogDescription>Update the details of the selected resource.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Resource Name *</label>
                <Input
                  placeholder="e.g., Epson PowerLite Projector"
                  value={editResource.name}
                  onChange={(e) => setEditResource(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Type *</label>
                <Select value={editResource.type} onValueChange={(value: Resource['type']) => 
                  setEditResource(prev => ({ ...prev, type: value }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="projector">Projector</SelectItem>
                    <SelectItem value="laptop">Laptop</SelectItem>
                    <SelectItem value="camera">Camera</SelectItem>
                    <SelectItem value="microphone">Microphone</SelectItem>
                    <SelectItem value="tablet">Tablet</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Description *</label>
                <Textarea
                  placeholder="Brief description of the resource..."
                  value={editResource.description}
                  onChange={(e) => setEditResource(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Quantity *</label>
                  <Input
                    type="number"
                    min="0"
                    value={editResource.quantity}
                    onChange={(e) => setEditResource(prev => ({ ...prev, quantity: parseInt(e.target.value) }))}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Condition</label>
                  <Select value={editResource.condition} onValueChange={(value: Resource['condition']) => 
                    setEditResource(prev => ({ ...prev, condition: value }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="excellent">Excellent</SelectItem>
                      <SelectItem value="good">Good</SelectItem>
                      <SelectItem value="fair">Fair</SelectItem>
                      <SelectItem value="needs-repair">Needs Repair</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Location *</label>
                <Input
                  placeholder="e.g., Room 201 Equipment Center"
                  value={editResource.location}
                  onChange={(e) => setEditResource(prev => ({ ...prev, location: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Specifications</label>
                <Textarea
                  placeholder="Technical specifications and features..."
                  value={editResource.specifications}
                  onChange={(e) => setEditResource(prev => ({ ...prev, specifications: e.target.value }))}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleEditResource} className="flex-1" variant="hero">Update Resource</Button>
                <Button variant="outline" onClick={() => setEditResourceDialogOpen(false)} className="flex-1">Cancel</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminDashboard;