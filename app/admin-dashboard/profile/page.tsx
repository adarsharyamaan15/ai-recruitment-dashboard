"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { X, Loader2, Eye, EyeOff, Camera, User, Mail, Phone, Lock, Shield, Settings, Activity, Users, BarChart3 } from "lucide-react";
import { toast } from "sonner";

interface AdminProfile {
  id: string;
  name: string | null | undefined;
  email: string;
  phone: string | null | undefined;
  role: string;
  createdAt: string;
  lastLoginAt?: string;
}

export default function AdminProfilePage() {
  const { data: session, status: sessionStatus, update } = useSession();
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Profile photo states
  const [profilePhotoFile, setProfilePhotoFile] = useState<File | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null);
  const [profilePhotoError, setProfilePhotoError] = useState<string | null>(null);

  // Contact info states
  const [phone, setPhone] = useState(session?.user?.phone || "");
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Password change states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Admin stats states
  const [adminStats, setAdminStats] = useState({
    totalProviders: 0,
    pendingApprovals: 0,
    totalConsumers: 0,
    totalRevenue: 0,
    activeProjects: 0,
    supportTickets: 0
  });

  useEffect(() => {
    if (sessionStatus === "authenticated" && session?.user) {
      setProfile({
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        phone: session.user.phone || null,
        role: (session.user as any).role,
        createdAt: new Date().toISOString(), // This would come from the API
      });
      setPhone(session.user.phone || "");
      setIsLoading(false);
    }
  }, [sessionStatus, session]);

  useEffect(() => {
    // Fetch admin stats
    const fetchAdminStats = async () => {
      try {
        const [providersRes, consumersRes, supportRes] = await Promise.all([
          fetch("/api/admin/providers"),
          fetch("/api/consumers"),
          fetch("/api/admin/support")
        ]);

        const providers = await providersRes.json();
        const consumers = await consumersRes.json();
        const support = await supportRes.json();

        setAdminStats({
          totalProviders: providers.length || 0,
          pendingApprovals: providers.filter((p: any) => !p.isApproved).length || 0,
          totalConsumers: consumers.length || 0,
          totalRevenue: 0, // This would come from a revenue API
          activeProjects: 0, // This would come from a projects API
          supportTickets: support.length || 0
        });
      } catch (error) {
        console.error("Error fetching admin stats:", error);
      }
    };

    if (sessionStatus === "authenticated") {
      fetchAdminStats();
    }
  }, [sessionStatus]);

  const handleProfilePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setProfilePhotoError("File size must be less than 5MB");
        return;
      }
      setProfilePhotoFile(file);
      setProfilePhotoError(null);
      const reader = new FileReader();
      reader.onload = (e) => {
        setProfilePhotoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSavePhone = async () => {
    if (!phone.trim()) {
      setPhoneError("Phone number is required");
      return;
    }

    setIsSavingPhone(true);
    setPhoneError(null);

    try {
      const response = await fetch("/api/admin/profile/phone", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update phone");
      }

      toast.success("Phone number updated successfully");
      await update(); // Update session
    } catch (error) {
      setPhoneError(error instanceof Error ? error.message : "Failed to update phone");
      toast.error("Failed to update phone number");
    } finally {
      setIsSavingPhone(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("All fields are required");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters long");
      return;
    }

    setIsChangingPassword(true);
    setPasswordError(null);

    try {
      const response = await fetch("/api/admin/profile/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to change password");
      }

      toast.success("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Failed to change password");
      toast.error("Failed to change password");
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (sessionStatus === "loading") {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (sessionStatus === "unauthenticated") {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-muted-foreground">Please log in to view your profile.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center text-red-500">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-2">Admin Profile</h1>
          <p className="text-lg text-gray-600">Manage your admin account and view system statistics</p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Profile Picture & Contact */}
          <div className="lg:col-span-1 space-y-6">
            {/* Profile Picture Card */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardContent className="p-6">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="relative">
                    <Avatar className="h-32 w-32 ring-4 ring-white shadow-2xl">
                      <AvatarImage src={profilePhotoPreview || ""} />
                      <AvatarFallback className="text-2xl font-bold bg-gradient-to-br from-red-500 to-orange-600 text-white">
                        {profile?.name?.[0]?.toUpperCase() || "A"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-2 -right-2">
                      <input
                        type="file"
                        accept="image/png, image/jpeg"
                        className="hidden"
                        id="profile-photo-input"
                        onChange={handleProfilePhotoChange}
                      />
                      <Button
                        asChild
                        size="icon"
                        className="h-10 w-10 rounded-full bg-red-600 hover:bg-red-700 shadow-lg"
                      >
                        <label htmlFor="profile-photo-input" className="cursor-pointer">
                          <Camera className="h-5 w-5" />
                        </label>
                      </Button>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-xl font-semibold text-gray-900">{profile?.name || "Admin"}</h3>
                    <p className="text-gray-600">{profile?.email}</p>
                    <Badge variant="destructive" className="mt-2">
                      <Shield className="h-3 w-3 mr-1" />
                      Administrator
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contact Information Card */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Mail className="h-6 w-6 text-red-600" />
                  Contact Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="email" className="text-sm font-medium text-gray-700">Email Address</Label>
                  <div className="mt-1 flex items-center gap-2">
                    <Input 
                      id="email" 
                      value={profile?.email || ""} 
                      readOnly 
                      className="bg-gray-50 border-gray-200" 
                    />
                    <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200">
                      Verified
                    </Badge>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="phone" className="text-sm font-medium text-gray-700">Phone Number</Label>
                  <div className="mt-1 flex gap-2">
                    <Input 
                      id="phone" 
                      value={phone} 
                      onChange={e => setPhone(e.target.value)}
                      placeholder="+1 (555) 123-4567"
                      className="flex-1"
                    />
                    <Button 
                      size="sm" 
                      onClick={handleSavePhone} 
                      disabled={isSavingPhone}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {isSavingPhone ? <Loader2 className="animate-spin h-4 w-4" /> : "Save"}
                    </Button>
                  </div>
                  {phoneError && <p className="text-xs text-red-500 mt-1">{phoneError}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Security Card */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Lock className="h-6 w-6 text-red-600" />
                  Security Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="current-password" className="text-sm font-medium text-gray-700">Current Password</Label>
                  <div className="mt-1 relative">
                    <Input
                      id="current-password"
                      type={showCurrentPassword ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      {showCurrentPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="new-password" className="text-sm font-medium text-gray-700">New Password</Label>
                  <div className="mt-1 relative">
                    <Input
                      id="new-password"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="confirm-password" className="text-sm font-medium text-gray-700">Confirm New Password</Label>
                  <div className="mt-1 relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {passwordError && (
                  <p className="text-xs text-red-500">{passwordError}</p>
                )}

                <Button
                  onClick={handleChangePassword}
                  disabled={isChangingPassword}
                  className="w-full bg-red-600 hover:bg-red-700"
                >
                  {isChangingPassword ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Changing Password...
                    </>
                  ) : (
                    "Change Password"
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Admin Statistics & System Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Admin Statistics */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <BarChart3 className="h-6 w-6 text-red-600" />
                  System Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{adminStats.totalProviders}</div>
                    <div className="text-sm text-gray-600">Total Providers</div>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <div className="text-2xl font-bold text-yellow-600">{adminStats.pendingApprovals}</div>
                    <div className="text-sm text-gray-600">Pending Approvals</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{adminStats.totalConsumers}</div>
                    <div className="text-sm text-gray-600">Total Consumers</div>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">{adminStats.supportTickets}</div>
                    <div className="text-sm text-gray-600">Support Tickets</div>
                  </div>
                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <div className="text-2xl font-bold text-orange-600">{adminStats.activeProjects}</div>
                    <div className="text-sm text-gray-600">Active Projects</div>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-600">${adminStats.totalRevenue.toLocaleString()}</div>
                    <div className="text-sm text-gray-600">Total Revenue</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Account Information */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <User className="h-6 w-6 text-red-600" />
                  Account Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">User ID</Label>
                    <p className="text-sm text-gray-600 mt-1">{profile?.id}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Role</Label>
                    <p className="text-sm text-gray-600 mt-1">
                      <Badge variant="destructive">
                        <Shield className="h-3 w-3 mr-1" />
                        Administrator
                      </Badge>
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Account Created</Label>
                    <p className="text-sm text-gray-600 mt-1">
                      {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "N/A"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Last Login</Label>
                    <p className="text-sm text-gray-600 mt-1">
                      {profile?.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleDateString() : "N/A"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Activity className="h-6 w-6 text-red-600" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center justify-center space-y-2"
                    onClick={() => window.open('/admin-dashboard', '_blank')}
                  >
                    <Users className="h-6 w-6" />
                    <span>Manage Providers</span>
                  </Button>
                  <Button 
                    variant="outline" 
                    className="h-20 flex flex-col items-center justify-center space-y-2"
                    onClick={() => window.open('/admin-dashboard?tab=support', '_blank')}
                  >
                    <Settings className="h-6 w-6" />
                    <span>Support Queries</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
} 