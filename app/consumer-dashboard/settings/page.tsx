"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  Settings, 
  User, 
  Bell, 
  Shield, 
  CreditCard, 
  Globe, 
  Save, 
  Loader2,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Camera,
  Trash2,
  Download,
  Upload,
  Key,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Building,
  Users,
  Lock,
  Unlock,
  Wifi,
  WifiOff,
  Smartphone,
  Monitor,
  Tablet,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface UserSettings {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  location?: string;
  bio?: string;
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
    marketing: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'private';
    showEmail: boolean;
    showPhone: boolean;
    allowMessages: boolean;
  };
  preferences: {
    language: string;
    timezone: string;
    currency: string;
    theme: 'light' | 'dark' | 'system';
  };
}

export default function ConsumerSettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [settings, setSettings] = useState<UserSettings>({
    name: '',
    email: '',
    phone: '',
    company: '',
    location: '',
    bio: '',
    notifications: {
      email: true,
      push: true,
      sms: false,
      marketing: false,
    },
    privacy: {
      profileVisibility: 'public',
      showEmail: false,
      showPhone: false,
      allowMessages: true,
    },
    preferences: {
      language: 'en',
      timezone: 'UTC',
      currency: 'USD',
      theme: 'system',
    },
  });

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (session?.user) {
      loadUserSettings();
    }
  }, [session]);

  const loadUserSettings = async () => {
    try {
      const response = await fetch("/api/consumer/profile");
      if (response.ok) {
        const data = await response.json();
        setSettings(prev => ({
          ...prev,
          name: data.name || session?.user?.name || '',
          email: data.email || session?.user?.email || '',
          phone: data.phone || '',
          company: data.company || '',
          location: data.location || '',
          bio: data.bio || '',
        }));
      }
    } catch (error) {
      console.error("Error loading user settings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/consumer/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        toast.success("Settings saved successfully!");
      } else {
        toast.error("Failed to save settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (status === "loading" || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] bg-black">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    );
  }

  return (
    <div className="space-y-8 text-white">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-red-500/50">
            <Settings className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-red-300 bg-clip-text text-transparent">
              Account settings
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Manage your profile, preferences, and account settings.
            </p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Settings */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="lg:col-span-2 space-y-6"
        >
          {/* Profile Information */}
          <Card className="border border-white/10 shadow-lg bg-zinc-900/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <User className="h-5 w-5 text-blue-300" />
                Profile information
              </CardTitle>
              <CardDescription className="text-zinc-400">
                Update your personal information and profile details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={session?.user?.image || ""} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xl font-semibold">
                    {session?.user?.name?.charAt(0) || "C"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="border-zinc-700 text-zinc-200 hover:bg-zinc-900">
                    <Camera className="h-4 w-4 mr-2" />
                    Change photo
                  </Button>
                  <Button variant="outline" size="sm" className="border-zinc-800 text-red-300 hover:bg-red-500/10">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Remove
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm text-zinc-200">Full name</Label>
                  <Input
                    id="name"
                    value={settings.name}
                    onChange={(e) => setSettings(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter your full name"
                    className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm text-zinc-200">Email address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={settings.email}
                    onChange={(e) => setSettings(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="Enter your email"
                    className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm text-zinc-200">Phone number</Label>
                  <Input
                    id="phone"
                    value={settings.phone}
                    onChange={(e) => setSettings(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="Enter your phone number"
                    className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company" className="text-sm text-zinc-200">Company</Label>
                  <Input
                    id="company"
                    value={settings.company}
                    onChange={(e) => setSettings(prev => ({ ...prev, company: e.target.value }))}
                    placeholder="Enter your company name"
                    className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location" className="text-sm text-zinc-200">Location</Label>
                  <Input
                    id="location"
                    value={settings.location}
                    onChange={(e) => setSettings(prev => ({ ...prev, location: e.target.value }))}
                    placeholder="Enter your location"
                    className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bio" className="text-sm text-zinc-200">Bio</Label>
                  <Textarea
                    id="bio"
                    value={settings.bio}
                    onChange={(e) => setSettings(prev => ({ ...prev, bio: e.target.value }))}
                    placeholder="Tell us about yourself"
                    rows={3}
                    className="bg-zinc-950 border-white/10 text-white placeholder:text-zinc-500"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card className="border border-white/10 shadow-lg bg-zinc-900/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <Bell className="h-5 w-5 text-emerald-300" />
                Notification preferences
              </CardTitle>
              <CardDescription className="text-zinc-400">
                Choose how you want to receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-sm text-zinc-200">Email notifications</Label>
                  <p className="text-sm text-zinc-400">Receive notifications via email</p>
                </div>
                <Switch
                  checked={settings.notifications.email}
                  onCheckedChange={(checked) => 
                    setSettings(prev => ({
                      ...prev,
                      notifications: { ...prev.notifications, email: checked }
                    }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-sm text-zinc-200">Push notifications</Label>
                  <p className="text-sm text-zinc-400">Receive push notifications in browser</p>
                </div>
                <Switch
                  checked={settings.notifications.push}
                  onCheckedChange={(checked) => 
                    setSettings(prev => ({
                      ...prev,
                      notifications: { ...prev.notifications, push: checked }
                    }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-sm text-zinc-200">SMS notifications</Label>
                  <p className="text-sm text-zinc-400">Receive notifications via SMS</p>
                </div>
                <Switch
                  checked={settings.notifications.sms}
                  onCheckedChange={(checked) => 
                    setSettings(prev => ({
                      ...prev,
                      notifications: { ...prev.notifications, sms: checked }
                    }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-sm text-zinc-200">Marketing communications</Label>
                  <p className="text-sm text-zinc-400">Receive marketing emails and updates</p>
                </div>
                <Switch
                  checked={settings.notifications.marketing}
                  onCheckedChange={(checked) => 
                    setSettings(prev => ({
                      ...prev,
                      notifications: { ...prev.notifications, marketing: checked }
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Privacy Settings */}
          <Card className="border border-white/10 shadow-lg bg-zinc-900/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <Shield className="h-5 w-5 text-purple-300" />
                Privacy &amp; security
              </CardTitle>
              <CardDescription className="text-zinc-400">
                Control your privacy settings and data visibility
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-sm text-zinc-200">Profile visibility</Label>
                  <p className="text-sm text-zinc-400">Make your profile visible to experts</p>
                </div>
                <Switch
                  checked={settings.privacy.profileVisibility === 'public'}
                  onCheckedChange={(checked) => 
                    setSettings(prev => ({
                      ...prev,
                      privacy: { 
                        ...prev.privacy, 
                        profileVisibility: checked ? 'public' : 'private' 
                      }
                    }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-sm text-zinc-200">Show email to experts</Label>
                  <p className="text-sm text-zinc-400">Allow experts to see your email address</p>
                </div>
                <Switch
                  checked={settings.privacy.showEmail}
                  onCheckedChange={(checked) => 
                    setSettings(prev => ({
                      ...prev,
                      privacy: { ...prev.privacy, showEmail: checked }
                    }))
                  }
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-sm text-zinc-200">Allow direct messages</Label>
                  <p className="text-sm text-zinc-400">Allow experts to send you direct messages</p>
                </div>
                <Switch
                  checked={settings.privacy.allowMessages}
                  onCheckedChange={(checked) => 
                    setSettings(prev => ({
                      ...prev,
                      privacy: { ...prev.privacy, allowMessages: checked }
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Sidebar */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="space-y-6"
        >
          {/* Account Status */}
          <Card className="border border-white/10 shadow-lg bg-zinc-900/80">
            <CardHeader>
              <CardTitle className="text-lg text-white">Account status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-emerald-400 rounded-full shadow-[0_0_12px_rgba(74,222,128,0.9)]"></div>
                <span className="text-sm font-medium text-zinc-100">Active</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="h-4 w-4 text-emerald-300" />
                <span className="text-sm text-zinc-200">Email verified</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="h-4 w-4 text-emerald-300" />
                <span className="text-sm text-zinc-200">Profile complete</span>
              </div>
              <Badge className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-0">
                Premium client
              </Badge>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="border border-white/10 shadow-lg bg-zinc-900/80">
            <CardHeader>
              <CardTitle className="text-lg text-white">Quick actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start border-zinc-700 text-zinc-200 hover:bg-zinc-900">
                <Download className="h-4 w-4 mr-2" />
                Export data
              </Button>
              <Button variant="outline" className="w-full justify-start border-zinc-700 text-zinc-200 hover:bg-zinc-900">
                <Key className="h-4 w-4 mr-2" />
                Change password
              </Button>
              <Button variant="outline" className="w-full justify-start border-zinc-700 text-zinc-200 hover:bg-zinc-900">
                <Globe className="h-4 w-4 mr-2" />
                Language settings
              </Button>
            </CardContent>
          </Card>

          {/* Save Button */}
          <Card className="border border-white/10 shadow-lg bg-zinc-900/80">
            <CardContent className="pt-6">
              <Button 
                onClick={handleSaveSettings}
                disabled={isSaving}
                className="w-full bg-white text-black hover:bg-zinc-200"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save changes
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
} 