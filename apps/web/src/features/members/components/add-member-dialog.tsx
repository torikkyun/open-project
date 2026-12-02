import { useState } from "react";
import { Plus, Search } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { matchesMember } from "../utils/member-workload";

export function AddMemberDialog({
  open,
  onOpenChange,
  candidates,
  loading,
  error,
  pendingId,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidates: User[];
  loading: boolean;
  error: string | null;
  pendingId: UUID | null;
  onAdd: (userId: UUID) => void;
}) {
  const [query, setQuery] = useState("");
  const visible = candidates.filter((candidate) =>
    matchesMember(candidate, query),
  );

  function handleOpenChange(next: boolean) {
    if (!next) setQuery("");
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Thêm thành viên</DialogTitle>
          <DialogDescription>
            Chọn một tài khoản đang hoạt động để thêm vào dự án.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm theo tên hoặc email"
            aria-label="Tìm tài khoản để thêm vào dự án"
            autoFocus
            className="h-9 pl-8"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="-mx-1 max-h-64 min-h-16 overflow-y-auto px-1">
          {loading ? (
            <p className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
              <Spinner />
              Đang tải tài khoản…
            </p>
          ) : visible.length ? (
            <ul className="flex flex-col gap-0.5">
              {visible.map((candidate) => (
                <li key={candidate.id}>
                  <button
                    type="button"
                    disabled={pendingId !== null}
                    onClick={() => onAdd(candidate.id)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left outline-none transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60"
                  >
                    <UserAvatar user={candidate} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium">
                        {candidate.full_name}
                      </span>
                      <span className="truncate text-meta text-muted-foreground">
                        {candidate.email}
                      </span>
                    </span>
                    {pendingId === candidate.id ? (
                      <Spinner />
                    ) : (
                      <Plus
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {query
                ? "Không tìm thấy tài khoản phù hợp."
                : "Không còn tài khoản nào để thêm."}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
