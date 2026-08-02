"use client";

import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Notification {
  _id: string;
  actor: { _id: string; name: string } | null;
  recipe: { _id: string; title: string } | null;
  type: "rating" | "comment" | "favorite";
  read: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch("/api/notifications")
      .then((res) => res.json())
      .then((data) => {
        if (data.notifications) {
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount);
        }
      })
      .catch(console.error);
  }, []);

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch("/api/notifications/mark-all-read", {
        method: "PATCH",
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, read: true }))
        );
        setUnreadCount(0);
        toast.success("All notifications marked as read");
      }
    } catch (error) {
      console.error("Failed to mark all as read", error);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    setOpen(false); // Close dropdown on click

    if (!notification.read) {
      try {
        const res = await fetch(`/api/notifications/${notification._id}/read`, {
          method: "PATCH",
        });
        if (res.ok) {
          setNotifications((prev) =>
            prev.map((n) =>
              n._id === notification._id ? { ...n, read: true } : n
            )
          );
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
      } catch (error) {
        console.error("Failed to mark as read", error);
      }
    }
    if (notification.recipe) {
      const targetPath = `/screens/recipe/${notification.recipe._id}`;
      const isSamePage = pathname === targetPath;

      if (notification.type === "favorite") {
        if (isSamePage) {
          router.replace(targetPath, { scroll: true });
        } else {
          router.push(targetPath);
        }
      } else {
        const hashTarget = `${targetPath}#rate-and-review`;
        if (isSamePage) {
          router.replace(hashTarget);
          // Manually trigger scroll if already on the page, as Next.js doesn't always handle it smoothly on replace
          setTimeout(() => {
            document.getElementById("rate-and-review")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 50);
        } else {
          router.push(hashTarget);
        }
      }
    }
  };

  const handleDismiss = async (e: React.MouseEvent, notification: Notification) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/notifications/${notification._id}/dismiss`, {
        method: "PATCH",
      });
      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => n._id !== notification._id));
        if (!notification.read) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
      }
    } catch (error) {
      console.error("Failed to dismiss notification", error);
    }
  };

  const timeAgo = (date: string) => {
    const seconds = Math.floor(
      (new Date().getTime() - new Date(date).getTime()) / 1000
    );
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return "just now";
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5 text-secondary transition-colors hover:text-primary" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-h-[400px] overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-2">
          <DropdownMenuLabel className="p-0 font-semibold">Notifications</DropdownMenuLabel>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              onClick={handleMarkAllRead}
              className="h-auto p-0 text-xs text-blue-500 hover:text-blue-600 hover:bg-transparent"
            >
              Mark all as read
            </Button>
          )}
        </div>
        <DropdownMenuSeparator />
        {notifications.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No notifications yet
          </div>
        ) : (
          <div className="flex flex-col">
            {notifications.map((notification) => (
              <DropdownMenuItem
                key={notification._id}
                onClick={() => handleNotificationClick(notification)}
                className={cn(
                  "flex items-start justify-between gap-2 p-4 cursor-pointer focus:bg-primary/5 group",
                  !notification.read ? "bg-primary/5 border-l-2 border-primary" : "opacity-80"
                )}
              >
                <div className="flex flex-col gap-1">
                  <div className="text-sm">
                    <span className="font-semibold">{notification.actor?.name ?? "Someone"}</span>
                    {notification.type === "favorite" ? " favorited your recipe " : notification.type === "rating" ? " rated your recipe " : " commented on your recipe "}
                    <span className="font-medium">{notification.recipe?.title ?? "a deleted recipe"}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {timeAgo(notification.createdAt)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-0"
                  onClick={(e) => handleDismiss(e, notification)}
                >
                  <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                </Button>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
