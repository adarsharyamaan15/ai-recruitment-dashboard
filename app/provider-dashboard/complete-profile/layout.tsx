"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { signOut } from "next-auth/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  MessageSquare,
  User,
  BarChart3,
  LogOut,
  Menu,
  X,
  AlertCircle,
} from "lucide-react";

const navigation = [
  {
    name: "Dashboard Overview",
    href: "/provider-dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Clients & Chats",
    href: "/provider-dashboard/clients",
    icon: MessageSquare,
  },
  {
    name: "Profile Settings",
    href: "/provider-dashboard/settings",
    icon: User,
  },
  {
    name: "Earnings & Analytics",
    href: "/provider-dashboard/earnings",
    icon: BarChart3,
  },
];

export default function ProviderDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileStatus, setProfileStatus] = useState<'loading' | 'incomplete' | 'pending' | 'approved'>('loading');
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();

  // Add session status logging
  useEffect(() => {
    console.log("Layout - Session Status:", sessionStatus);
    console.log("Layout - Session Data:", session);
  }, [sessionStatus, session]);

  // Handle session check in useEffect
  useEffect(() => {
    if (sessionStatus === "authenticated") {
      if (!session?.user || (session.user as any).role !== "PROVIDER") {
        router.replace("/login/provider");
      }
    }
  }, [sessionStatus, session, router]);

  // Handle redirects based on profile status
  useEffect(() => {
    if (profileStatus === 'incomplete') {
      router.replace("/expert-vetting");
    } else if (profileStatus === 'pending' && pathname !== "/provider-dashboard/settings") {
      router.replace("/provider-dashboard/settings");
    }
  }, [profileStatus, pathname, router]);

  // Profile fetching effect
  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      if (sessionStatus !== "authenticated") {
        return;
      }

      try {
        const response = await fetch("/api/provider/profile");
        const responseText = await response.text();
        
        if (!isMounted) return;

        let data;
        try {
          data = JSON.parse(responseText);
        } catch (e) {
          console.error("Layout - Parse error:", e);
          return;
        }

        if (!response.ok) {
          console.error("Layout - API error:", data);
          return;
        }

        if (isMounted) {
          setProfile(data);
          
          // Determine profile status
          if (!data.providerProfile) {
            setProfileStatus('incomplete');
          } else {
            // Check if profile is approved by admin (this should be the primary check)
            const isProfileApproved = data.providerProfile.isApproved === true || 
              data.providerProfile.status === "APPROVED" ||
              data.providerProfile.status === "ACTIVE";
            
            // If profile is approved, set status to approved regardless of other checks
            if (isProfileApproved) {
              setProfileStatus('approved');
            } else {
              // Check if this is a newly created profile (just signed up) - only if not approved
              const isNewProfile = !data.providerProfile.coreCapability || 
                !data.providerProfile.positioningStatement ||
                !data.providerProfile.mainDomain ||
                data.providerProfile.vettingStep < 4;
              
              // Check if profile is complete using the new vetting form criteria
              const isProfileComplete = data.providerProfile.coreCapability &&
                data.providerProfile.positioningStatement &&
                data.providerProfile.tonePreference &&
                data.providerProfile.mainDomain &&
                data.providerProfile.subSpecialities &&
                data.providerProfile.subSpecialities.length > 0 &&
                data.providerProfile.topExperiences &&
                data.providerProfile.topExperiences.length > 0 &&
                data.providerProfile.industryExpertise &&
                data.providerProfile.industryExpertise.length > 0 &&
                data.providerProfile.advisoryTypes &&
                data.providerProfile.engagementModels &&
                data.providerProfile.engagementModels.length > 0 &&
                data.providerProfile.timeCommitment &&
                data.providerProfile.rateRange &&
                data.providerProfile.languages &&
                data.providerProfile.languages.length > 0 &&
                data.providerProfile.travelWillingness &&
                data.providerProfile.mobileNumber &&
                data.providerProfile.ndaAccepted;

              if (isNewProfile || !isProfileComplete) {
                setProfileStatus('incomplete');
              } else {
                setProfileStatus('pending');
              }
            }
          }
        }
      } catch (error) {
        console.error("Layout - Fetch error:", error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [sessionStatus, session?.user?.id]);

  if (sessionStatus === "loading" || isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // Show complete profile message if profile is not complete
  if (profileStatus === 'incomplete' && pathname === "/provider-dashboard/complete-profile") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 py-8">
        <div className="w-full max-w-2xl px-4">
          <Alert className="mb-8 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 mr-2" />
            <div className="flex flex-col">
              <AlertTitle>Complete Your Profile</AlertTitle>
              <AlertDescription className="mt-0 ml-0">
                Please complete your profile to start receiving client requests. Your profile will be reviewed by our admin team after submission.
              </AlertDescription>
            </div>
          </Alert>
          {children}
        </div>
      </div>
    );
  }

  // If profile is not approved, only show the profile page
  if (profileStatus === 'pending' && pathname !== "/provider-dashboard/settings") {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const handleLogout = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Mobile sidebar backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 w-64 transform bg-white shadow-lg transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:inset-0",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-full flex-col">
          {/* Sidebar header */}
          <div className="flex h-16 items-center justify-between px-4 border-b">
            <div className="flex items-center space-x-3">
              <Avatar>
                <AvatarImage src={session?.user?.image || ""} />
                <AvatarFallback>
                  {session?.user?.name?.charAt(0) || "P"}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">{session?.user?.name}</p>
                <p className="text-xs text-muted-foreground">Provider</p>
              </div>
            </div>
            <button
              className="lg:hidden"
              onClick={() => setIsSidebarOpen(false)}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-2 py-4">
            {navigation.map((item) => (
              <Button
                key={item.name}
                variant={pathname === item.href ? "secondary" : "ghost"}
                className="w-full justify-start"
                onClick={() => {
                  router.push(item.href);
                  setIsSidebarOpen(false);
                }}
              >
                <item.icon className="mr-2 h-5 w-5" />
                {item.name}
              </Button>
            ))}
          </nav>

          {/* Logout button */}
          <div className="border-t p-4">
            <Button
              variant="ghost"
              className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-5 w-5" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {/* Mobile header */}
        <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-white px-4 lg:hidden">
          <button
            className="text-gray-500 hover:text-gray-600"
            onClick={() => setIsSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex items-center space-x-3">
            <Avatar>
              <AvatarImage src={session?.user?.image || ""} />
              <AvatarFallback>
                {session?.user?.name?.charAt(0) || "P"}
              </AvatarFallback>
            </Avatar>
          </div>
        </div>

        {/* Page content */}
        <div className="p-4 lg:p-8">{children}</div>
      </main>
    </div>
  );
} 