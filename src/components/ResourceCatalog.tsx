import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { useToast } from '@/hooks/use-toast';
import { useResources } from '@/hooks/useResources';
import { useRequests } from '@/hooks/useRequests';
import { 
  Search, 
  Filter, 
  ArrowLeft, 
  Monitor, 
  Laptop, 
  Camera, 
  Mic, 
  Tablet, 
  Package,
  Calendar as CalendarIcon,
  Bell,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';
import { Resource, ResourceRequest, NotifyRequest } from '@/types/Resource';
import { format } from 'date-fns';

interface ResourceCatalogProps {
  onBack?: () => void;
}

const ResourceCatalog: React.FC<ResourceCatalogProps> = ({ onBack }) => {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const { toast } = useToast();
  const { resources, loading: resourcesLoading } = useResources();
  const { createRequest } = useRequests();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedAvailability, setSelectedAvailability] = useState<string>('all');
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [notifyRequests, setNotifyRequests] = useState<NotifyRequest[]>([]);
  
  // Request form state
  const [purpose, setPurpose] = useState('');
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [quantity, setQuantity] = useState(1);

  // Resources are now loaded via useResources hook

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'projector': return <Monitor className="w-5 h-5" />;
      case 'laptop': return <Laptop className="w-5 h-5" />;
      case 'camera': return <Camera className="w-5 h-5" />;
      case 'microphone': return <Mic className="w-5 h-5" />;
      case 'tablet': return <Tablet className="w-5 h-5" />;
      default: return <Package className="w-5 h-5" />;
    }
  };

  const getAvailabilityStatus = (available: number, total: number) => {
    if (available === 0) return { status: 'unavailable', color: 'destructive' as const };
    if (available <= total * 0.3) return { status: 'limited', color: 'warning' as const };
    return { status: 'available', color: 'success' as const };
  };

  const filteredResources = resources.filter(resource => {
    const matchesSearch = resource.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         resource.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || resource.type === selectedType;
    const matchesAvailability = selectedAvailability === 'all' || 
                               (selectedAvailability === 'available' && resource.available > 0) ||
                               (selectedAvailability === 'unavailable' && resource.available === 0);
    
    return matchesSearch && matchesType && matchesAvailability;
  });

  const handleRequestSubmit = async () => {
    if (!selectedResource || !user || !purpose || !startDate || !endDate) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    // Validate request duration based on user role
    const durationInDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const maxDuration = user.role === 'student' ? 2 : 7;
    
    if (durationInDays > maxDuration) {
      toast({
        title: "Duration Limit Exceeded",
        description: `${user.role === 'student' ? 'Students' : 'Faculty'} can only request resources for up to ${maxDuration} days. Your request is for ${durationInDays} days.`,
        variant: "destructive"
      });
      return;
    }

    // Validate that end date is not before start date
    if (endDate < startDate) {
      toast({
        title: "Invalid Date Range",
        description: "End date cannot be before start date.",
        variant: "destructive"
      });
      return;
    }

    try {
      await createRequest({
        resourceId: selectedResource.id,
        resourceName: selectedResource.name,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role as 'student' | 'faculty',
        purpose,
        startDate,
        endDate,
        quantity,
      });

      // Simulate admin notification
      addNotification({
        title: 'New Resource Request',
        message: `${user.name} requested ${selectedResource.name} for ${purpose}`,
        type: 'info'
      });
      toast({ title: 'Success', description: 'Request submitted', variant: 'success' });


      // Reset form
      setPurpose('');
      setStartDate(undefined);
      setEndDate(undefined);
      setQuantity(1);
      setSelectedResource(null);
      setRequestDialogOpen(false);
    } catch (error) {
      console.error('Error submitting request:', error);
    }
  };

  const handleNotifyMe = (resource: Resource) => {
    if (!user) return;

    const existingNotify = notifyRequests.find(
      nr => nr.resourceId === resource.id && nr.userId === user.id
    );

    if (existingNotify) {
      toast({
        title: "Already Registered",
        description: "You're already registered for notifications about this resource.",
        variant: "destructive"
      });
      return;
    }

    const newNotifyRequest: NotifyRequest = {
      id: Date.now().toString(),
      resourceId: resource.id,
      resourceName: resource.name,
      userId: user.id,
      userEmail: user.email,
      createdAt: new Date()
    };

    setNotifyRequests(prev => [...prev, newNotifyRequest]);

    toast({
      title: "Notification Set",
      description: `You'll be notified when ${resource.name} becomes available.`,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {onBack && (
              <Button variant="ghost" size="icon" onClick={onBack}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
            )}
            <div>
              <h1 className="text-3xl font-bold text-foreground">Resource Catalog</h1>
              <p className="text-muted-foreground">Browse and request available equipment</p>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search resources..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Resource Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="projector">Projectors</SelectItem>
                  <SelectItem value="laptop">Laptops</SelectItem>
                  <SelectItem value="camera">Cameras</SelectItem>
                  <SelectItem value="microphone">Microphones</SelectItem>
                  <SelectItem value="tablet">Tablets</SelectItem>
                </SelectContent>
              </Select>
              <Select value={selectedAvailability} onValueChange={setSelectedAvailability}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="Availability" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Resources</SelectItem>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="unavailable">Out of Stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Resource Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResources.map((resource) => {
            const availability = getAvailabilityStatus(resource.available, resource.quantity);
            return (
              <Card key={resource.id} className="hover:shadow-lg transition-all duration-300">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {getResourceIcon(resource.type)}
                      <CardTitle className="text-lg">{resource.name}</CardTitle>
                    </div>
                    <Badge variant={availability.color}>
                      {availability.status}
                    </Badge>
                  </div>
                  <CardDescription>{resource.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Available:</span>
                      <span className="font-medium">{resource.available} of {resource.quantity}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Location:</span>
                      <span className="font-medium">{resource.location}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Condition:</span>
                      <span className="font-medium capitalize">{resource.condition}</span>
                    </div>
                    {resource.specifications && (
                      <div className="text-xs text-muted-foreground border-t pt-2">
                        {resource.specifications}
                      </div>
                    )}
                    <div className="flex gap-2 pt-2">
                      {resource.available > 0 ? (
                        <Dialog open={requestDialogOpen && selectedResource?.id === resource.id} 
                               onOpenChange={(open) => {
                                 setRequestDialogOpen(open);
                                 if (open) setSelectedResource(resource);
                               }}>
                          <DialogTrigger asChild>
                            <Button className="flex-1" variant="hero">
                              Request Resource
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                              <DialogTitle>Request {resource.name}</DialogTitle>
                              <DialogDescription>
                                Fill out the details for your resource request.
                                {user && (
                                  <div className="mt-2 text-sm text-muted-foreground">
                                    <Clock className="w-4 h-4 inline mr-1" />
                                    {user.role === 'student' 
                                      ? 'Students can request resources for up to 2 days'
                                      : 'Faculty can request resources for up to 7 days'
                                    }
                                  </div>
                                )}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <label className="text-sm font-medium">Purpose *</label>
                                <Textarea
                                  placeholder="Describe how you'll use this resource..."
                                  value={purpose}
                                  onChange={(e) => setPurpose(e.target.value)}
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-sm font-medium">Start Date *</label>
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button
                                        variant="outline"
                                        className="w-full justify-start text-left font-normal"
                                      >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {startDate ? format(startDate, "PPP") : "Pick date"}
                                      </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                      <Calendar
                                        mode="single"
                                        selected={startDate}
                                        onSelect={setStartDate}
                                        initialFocus
                                      />
                                    </PopoverContent>
                                  </Popover>
                                </div>
                                <div>
                                  <label className="text-sm font-medium">End Date *</label>
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button
                                        variant="outline"
                                        className="w-full justify-start text-left font-normal"
                                      >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {endDate ? format(endDate, "PPP") : "Pick date"}
                                      </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                      <Calendar
                                        mode="single"
                                        selected={endDate}
                                        onSelect={setEndDate}
                                        initialFocus
                                      />
                                    </PopoverContent>
                                  </Popover>
                                </div>
                              </div>
                              <div>
                                <label className="text-sm font-medium">Quantity</label>
                                <Select value={quantity.toString()} onValueChange={(v) => setQuantity(parseInt(v))}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {Array.from({ length: Math.min(resource.available, 5) }, (_, i) => (
                                      <SelectItem key={i + 1} value={(i + 1).toString()}>
                                        {i + 1}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="flex gap-2">
                                <Button 
                                  onClick={handleRequestSubmit}
                                  className="flex-1"
                                  variant="hero"
                                >
                                  Submit Request
                                </Button>
                                <Button 
                                  variant="outline" 
                                  onClick={() => setRequestDialogOpen(false)}
                                  className="flex-1"
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : (
                        <Button
                          className="flex-1"
                          variant="outline"
                          onClick={() => handleNotifyMe(resource)}
                        >
                          <Bell className="w-4 h-4 mr-2" />
                          Notify Me
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filteredResources.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No resources found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search criteria or filters.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default ResourceCatalog;