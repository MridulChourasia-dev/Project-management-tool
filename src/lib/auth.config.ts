import type { NextAuthConfig } from "next-auth";

const protectedPrefixes = [
  "/dashboard",
  "/projects",
  "/tasks",
  "/board",
  "/calendar",
  "/team",
  "/settings",
];

export const authConfig = {
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const pathname = nextUrl.pathname;
      const isProtected = protectedPrefixes.some((prefix) =>
        pathname.startsWith(prefix)
      );
      const isAuthRoute =
        pathname.startsWith("/login") || pathname.startsWith("/register");

      if (isProtected && !isLoggedIn) {
        return false;
      }

      if (isAuthRoute && isLoggedIn) {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }

      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? "MEMBER";
        token.avatar = (user as { avatar?: string | null }).avatar ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = String(token.id);
        (session.user as { role?: string }).role = String(
          token.role ?? "MEMBER"
        );
        (session.user as { avatar?: string | null }).avatar =
          (token.avatar as string | null) ?? null;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
