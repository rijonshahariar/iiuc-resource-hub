import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { BookOpen, Users, Settings } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';

const Login: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();

  const handleUniversityLogin = async () => {
    setLoading(true);
    try {
      const firebaseUser = await signInWithGoogle();
      const success = await login(firebaseUser.email || '', undefined, firebaseUser);
      if (!success) {
        toast({
          title: "Login Failed",
          description: "Please select a valid IIUC email in the popup.",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error('University login error:', error); // Debug
      toast({
        title: "Authentication Error",
        description: error.message || "An error occurred during sign-in.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setLoading(true);
    try {
      console.log(`Attempting demo login for: ${demoEmail}`); // Debug
      const success = await login(demoEmail, 'test123');
      if (!success) {
        toast({
          title: "Demo Login Failed",
          description: "Invalid demo account or authentication error.",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error('Demo login error:', error); // Debug
      toast({
        title: "Demo Login Error",
        description: error.message || "An error occurred during demo sign-in.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary-glow to-secondary flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className='flex items-center justify-center'>
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg">
              <BookOpen className="w-10 h-10 text-primary" />
            </div>
            <div className='bg-white mx-5 rounded-full w-1 h-20'></div>
            <div className='w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg'>
              <img src="https://upload.wikimedia.org/wikipedia/commons/c/cf/PngItem_5916871.png" alt="IIUC Resource Hub" className="w-10 h-10" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white">IIUC Resource Hub</h1>
          <p className="text-white/80">Departmental Resource Checkout System</p>
        </div>

        <Card className="shadow-2xl border-0">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Welcome Back</CardTitle>
            <CardDescription className="text-center">
              Sign in to access the resource management system
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <Button 
                onClick={handleUniversityLogin}
                disabled={loading}
                className="w-full"
                variant="hero"
                size="lg"
              >
                {loading ? 'Logging In...' : 'Login with University Email'}
              </Button>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <Separator className="w-full" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or use demo accounts</span>
              </div>
            </div>

            <div className="grid gap-2">
              <Button
                onClick={() => handleDemoLogin('student1@ugrad.iiuc.ac.bd')}
                disabled={loading}
                variant="outline"
                className="w-full justify-start"
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Demo Student (Ahmed Rahman)
              </Button>
              
              <Button
                onClick={() => handleDemoLogin('faculty1@iiuc.ac.bd')}
                disabled={loading}
                variant="outline"
                className="w-full justify-start"
              >
                <Users className="w-4 h-4 mr-2" />
                Demo Faculty (Nazim Uddin)
              </Button>
              
              <Button
                onClick={() => handleDemoLogin('mohdali@admin.iiuc.ac.bd')}
                disabled={loading}
                variant="outline"
                className="w-full justify-start"
              >
                <Settings className="w-4 h-4 mr-2" />
                Demo Admin (Mohammad Ali)
              </Button>
            </div>

            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                International Islamic University Chittagong
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;