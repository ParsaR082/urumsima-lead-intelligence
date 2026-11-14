import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { createSessionCookie } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    // Check if any admin user already exists
    const adminCount = await prisma.user.count({
      where: { role: "ADMIN" },
    });

    if (adminCount > 0) {
      return NextResponse.json(
        { error: "راه‌اندازی اولیه قبلاً انجام شده است. لطفاً وارد سیستم شوید." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, email, password } = body;

    if (!name || !email || !password || password.length < 8) {
      return NextResponse.json(
        { error: "نام، ایمیل معتبر و رمز عبور حداقل ۸ کاراکتر الزامی است." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    const newAdmin = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        role: "ADMIN",
      },
    });

    await createSessionCookie({
      id: newAdmin.id,
      email: newAdmin.email,
      name: newAdmin.name,
      role: newAdmin.role,
    });

    return NextResponse.json({
      success: true,
      user: { id: newAdmin.id, email: newAdmin.email, name: newAdmin.name, role: newAdmin.role },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

