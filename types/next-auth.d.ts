import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image?: string;
      role: "user" | "admin";
      notificationsEnabled?: boolean;
    };
  }

  interface User {
    role: "user" | "admin";
    notificationsEnabled?: boolean;
  }
}

declare module "next-auth/adapters" {
  interface AdapterUser {
    role: "user" | "admin";
  }
}
