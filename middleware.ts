import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { NextRequestWithAuth } from "next-auth/middleware";

export default async function middleware(request: NextRequestWithAuth) {
  // Skip middleware for NextAuth API routes
  if (request.nextUrl.pathname.startsWith("/api/auth")) {
    return null;
  }

  let token;
  try {
    token = await getToken({ 
      req: request,
      secret: process.env.NEXTAUTH_SECRET 
    });
  } catch (error) {
    // If token retrieval fails, treat as unauthenticated
    console.error("Middleware - getToken error:", error);
    token = null;
  }
  
  const isAuth = !!token;
  const isAuthPage = request.nextUrl.pathname.startsWith("/login") || 
                    request.nextUrl.pathname.startsWith("/register") ||
                    request.nextUrl.pathname.startsWith("/signup");

  // Handle auth pages
  if (isAuthPage) {
    if (isAuth) {
      // For signup pages, don't redirect if they're in the signup flow
      if (request.nextUrl.pathname.startsWith("/signup")) {
        return null; // Allow the signup flow to complete
      }
      
      // Redirect based on role for other auth pages
      if ((token as any).role === "PROVIDER") {
        return NextResponse.redirect(new URL("/provider-dashboard", request.url));
      } else if ((token as any).role === "CONSUMER") {
        return NextResponse.redirect(new URL("/consumer-dashboard", request.url));
      }
    }
    return null;
  }

  const pathname = request.nextUrl.pathname;
  const isJobsListPage = pathname === "/client-jobs" || pathname === "/jobs";

  if (isJobsListPage) {
    return null;
  }

  const isJobDetailPage =
    /^\/jobs\/[^/]+$/.test(pathname) || /^\/client-jobs\/[^/]+$/.test(pathname);

  if (isJobDetailPage && !isAuth) {
    const from = pathname + (request.nextUrl.search || "");
    return NextResponse.redirect(
      new URL(`/login?from=${encodeURIComponent(from)}`, request.url)
    );
  }

  // Handle protected routes
  if (!isAuth) {
    // Allow unauthenticated access to the super secret admin login gate
    if (request.nextUrl.pathname.startsWith("/login/super-secret-admin")) {
      return null;
    }

    let from = request.nextUrl.pathname;
    if (request.nextUrl.search) {
      from += request.nextUrl.search;
    }

    return NextResponse.redirect(
      new URL(`/login?from=${encodeURIComponent(from)}`, request.url)
    );
  }

  // Handle provider routes
  if (isAuth && (token as any).role === "PROVIDER") {
    const isProviderDashboard = request.nextUrl.pathname.startsWith("/provider-dashboard");
    const isExpertVetting = request.nextUrl.pathname === "/expert-vetting";
    const isProfileApproval = request.nextUrl.pathname === "/profile-approval";
    
    // Fetch provider profile to check status
    const profileResponse = await fetch(`${request.nextUrl.origin}/api/provider/profile`, {
      headers: {
        cookie: request.headers.get("cookie") || "",
      },
    });
    
    if (profileResponse.ok) {
      const profile = await profileResponse.json();
      
      // Check if profile is approved by admin (this should be the primary check)
      const isProfileApproved = profile?.providerProfile && 
        (profile.providerProfile.isApproved === true || 
         profile.providerProfile.status === "APPROVED" ||
         profile.providerProfile.status === "ACTIVE");
      
      // Check if profile is complete using the vettingStep and status
      const isProfileComplete = profile?.providerProfile && 
        profile.providerProfile.vettingStep === 4 && // All 4 steps completed
        profile.providerProfile.status === "PENDING"; // Profile submitted for review
      
      // Debug logging
      console.log("Middleware - Profile check:", {
        pathname: request.nextUrl.pathname,
        vettingStep: profile?.providerProfile?.vettingStep,
        status: profile?.providerProfile?.status,
        isApproved: profile?.providerProfile?.isApproved,
        isProfileComplete,
        isProfileApproved,
        isProviderDashboard,
        isExpertVetting,
        isProfileApproval
      });
      
      // If profile is approved, always allow access to dashboard and redirect from other pages
      if (isProfileApproved) {
        if (isExpertVetting || isProfileApproval) {
          return NextResponse.redirect(new URL("/provider-dashboard", request.url));
        }
        return null; // Allow access to dashboard
      }
      
      // If profile is complete but not approved, redirect to profile approval page (except when already there)
      if (isProfileComplete && !isProfileApproved) {
        if (!isProfileApproval) {
          return NextResponse.redirect(new URL("/profile-approval", request.url));
        }
        return null; // Allow access to profile approval page
      }
      
      // Check if this is an incomplete profile that needs vetting
      const isIncompleteProfile = profile?.providerProfile && 
        (!profile.providerProfile.coreCapability || 
         !profile.providerProfile.positioningStatement ||
         profile.providerProfile.vettingStep < 4);
      
      // If profile is incomplete, redirect to vetting (except when already there)
      if (isIncompleteProfile && !isExpertVetting) {
        return NextResponse.redirect(new URL("/expert-vetting", request.url));
      }
      
      // Allow access to expert vetting page if profile is incomplete
      if (isExpertVetting) {
        return null;
      }
      
      // Allow access to profile approval page if profile is complete but not approved
      if (isProfileApproval) {
        return null;
      }
    }
  }



  return null;
}

export const config = {
  matcher: [
    "/consumer-dashboard/:path*",
    "/provider-dashboard/:path*",
    "/admin-dashboard/:path*",
    "/expert-vetting",
    "/profile-approval",
    "/login",
    "/register",
    "/signup/:path*",
    "/jobs/:path*",
    "/client-jobs/:path*",
  ],
}; 