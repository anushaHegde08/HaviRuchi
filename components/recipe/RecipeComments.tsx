"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useGlobalContext } from "@/context";
import { cn } from "@/lib/utils";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface CommentUser {
  _id: string;
  name: string;
  image?: string;
}

export interface IComment {
  _id: string;
  user: CommentUser;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export function RecipeComments({ recipeId }: { recipeId: string }) {
  const { data: session } = useSession();
  const router = useRouter();
  const { updateCommentCount } = useGlobalContext();

  const [comments, setComments] = useState<IComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/recipes/${recipeId}/comments`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setComments(data);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [recipeId]);

  const handleAuthRedirect = () => {
    if (!session) {
      toast.error("Please sign in to comment");
      router.push("/screens/sign-in");
      return true;
    }
    return false;
  };

  const handleSubmit = async () => {
    if (handleAuthRedirect()) return;
    if (text.trim().length === 0 || text.length > 1000) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/recipes/${recipeId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setComments([data, ...comments]);
      updateCommentCount(recipeId, 1);
      setText("");
      toast.success("Comment added!");
    } catch (err: any) {
      toast.error(err.message || "Failed to add comment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditSave = async (commentId: string) => {
    if (editText.trim().length === 0 || editText.length > 1000) return;

    try {
      const res = await fetch(
        `/api/recipes/${recipeId}/comments/${commentId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: editText }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setComments(comments.map((c) => (c._id === commentId ? data : c)));
      setEditingId(null);
      toast.success("Comment updated!");
    } catch (err: any) {
      toast.error(err.message || "Failed to update comment");
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;

    try {
      const res = await fetch(`/api/recipes/${recipeId}/comments/${deleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error);
      }
      setComments(comments.filter((c) => c._id !== deleteId));
      updateCommentCount(recipeId, -1);
      toast.success("Comment deleted");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete comment");
    } finally {
      setDeleteId(null);
    }
  };

  const timeAgo = (date: string) => {
    const seconds = Math.floor(
      (new Date().getTime() - new Date(date).getTime()) / 1000,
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

  const isEdited = (created: string, updated: string) => {
    const c = new Date(created).getTime();
    const u = new Date(updated).getTime();
    return u - c > 5000;
  };

  const isAdmin = session?.user?.role === "admin";
  const userId = session?.user?.id;

  return (
    <div className="flex flex-col gap-4 mt-4">
      <h2 className="text-xl font-semibold">Comments ({comments.length})</h2>

      <div className="flex flex-col gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onClick={() => handleAuthRedirect()}
          placeholder="Add a comment..."
          className="w-full min-h-[100px] p-3 rounded-md border border-input bg-transparent text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
        <div className="flex justify-between items-center">
          <span
            className={cn(
              "text-xs",
              text.length > 1000 ? "text-red-500" : "text-muted-foreground",
            )}
          >
            {text.length}/1000
          </span>
          <Button
            onClick={handleSubmit}
            disabled={
              isSubmitting || text.trim().length === 0 || text.length > 1000
            }
          >
            Post Comment
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading comments...</p>
      ) : (
        <div className="flex flex-col gap-4 mt-4">
          {comments.map((comment) => (
            <div
              key={comment._id}
              className="flex flex-col gap-1 pb-4 border-b"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">
                    {comment.user.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {timeAgo(comment.createdAt)}
                  </span>
                  {isEdited(comment.createdAt, comment.updatedAt) && (
                    <span className="text-xs text-muted-foreground italic">
                      (edited)
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  {userId === comment.user._id && (
                    <button
                      onClick={() => {
                        setEditingId(comment._id);
                        setEditText(comment.text);
                      }}
                      className="text-xs text-blue-500 hover:underline"
                    >
                      Edit
                    </button>
                  )}
                  {(userId === comment.user._id || isAdmin) && (
                    <button
                      onClick={() => setDeleteId(comment._id)}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>

              {editingId === comment._id ? (
                <div className="flex flex-col gap-2 mt-2">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full min-h-[80px] p-2 rounded-md border border-input text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                  <div className="flex justify-between items-center">
                    <span
                      className={cn(
                        "text-xs",
                        editText.length > 1000
                          ? "text-red-500"
                          : "text-muted-foreground",
                      )}
                    >
                      {editText.length}/1000
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => handleEditSave(comment._id)}
                        disabled={
                          editText.trim().length === 0 || editText.length > 1000
                        }
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-foreground whitespace-pre-wrap break-words">
                  {comment.text}
                </p>
              )}
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-sm text-muted-foreground italic">
              No comments yet — be the first to share your thoughts!
            </p>
          )}
        </div>
      )}

      <AlertDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Comment?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this comment? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:scale-[1.04]"
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
