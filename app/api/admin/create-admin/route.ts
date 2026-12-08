import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    // Existing admins may create further admins. When no admin exists yet the
    // first one can be bootstrapped, but only from a development server; in
    // production use `npm run db:seed` or create the account directly.
    const isAdmin = session?.user?.role === "ADMIN";
    if (!isAdmin) {
      const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
      if (adminCount > 0 || process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const { email, password, name } = await request.json();
    
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Create admin user
    const admin = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name: name || "Admin User",
        password: hashedPassword,
        role: "ADMIN",
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: "Admin user created successfully",
      user: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role
      }
    });

  } catch (error) {
    console.error("Error creating admin user:", error);
    return NextResponse.json({ error: "Failed to create admin user" }, { status: 500 });
  }
} 