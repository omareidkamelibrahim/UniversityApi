import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth'; // ✅ دالة فك التوكن من ملفك الحالي

// 🧩 المسارات المسموح بها لكل دور
const roleBasedRoutes: Record<string, string[]> = {
  ADMIN: ['/admin', '/dashboard', '/api/users'],
  INSTRUCTOR: ['/instructor', '/courses/manage'],
  USER: ['/profile', '/courses/enrolled'],
};

// 🧠 الدالة الأساسية التي تعمل على كل الطلبات المطابقة في matcher
export async function middleware(req: NextRequest) {
  const token = req.cookies.get('token')?.value;

  // لا يوجد توكن => إعادة إلى صفحة تسجيل الدخول
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  try {
    // ✅ فك التوكن واستخراج المستخدم
    const user: any = verifyToken(token);
    const pathname = req.nextUrl.pathname;

    // 🔒 تحقق من أن الدور له صلاحية الوصول إلى الصفحة الحالية
    for (const [role, paths] of Object.entries(roleBasedRoutes)) {
      if (paths.some((p) => pathname.startsWith(p))) {
        if (user.role !== role) {
          console.warn(`❌ Access denied for ${user.role} to ${pathname}`);
          return NextResponse.redirect(new URL('/unauthorized', req.url));
        }
      }
    }

    // ✅ السماح بالوصول
    return NextResponse.next();
  } catch (err) {
    console.error('JWT Verification Error:', err);
    return NextResponse.redirect(new URL('/login', req.url));
  }
}

// ⚙️ تحديد الصفحات والمسارات التي يطبّق عليها هذا الميدلوير
export const config = {
  matcher: [
    '/admin/:path*',
    '/dashboard/:path*',
    '/instructor/:path*',
    '/profile/:path*',
    '/courses/:path*',
    '/api/users/:path*',
  ],
};
