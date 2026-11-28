import { useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCreateProject } from "@/services/projects.service";

export function CreateProjectDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const createProjectMutation = useCreateProject();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) createProjectMutation.reset();
      }}
    >
      <DialogContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(event.currentTarget);
            createProjectMutation.mutate(
              {
                name: String(data.get("name")),
                project_key: String(data.get("project_key")).trim(),
                description:
                  String(data.get("description") ?? "").trim() || null,
              },
              {
                onSuccess: (project) => {
                  form.reset();
                  onOpenChange(false);
                  void navigate({
                    to: "/projects/$projectId",
                    params: { projectId: project.id },
                  });
                },
              },
            );
          }}
          className="flex flex-col gap-4"
        >
          <DialogHeader>
            <DialogTitle>Tạo dự án</DialogTitle>
            <DialogDescription>
              Nhập tên, mã và mô tả cho dự án mới.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="create-project-name">Tên dự án</FieldLabel>
              <Input
                id="create-project-name"
                name="name"
                placeholder="Tên dự án"
                required
                maxLength={160}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="create-project-key">Mã dự án</FieldLabel>
              <Input
                id="create-project-key"
                name="project_key"
                placeholder="Ví dụ: SAM"
                required
                minLength={2}
                maxLength={10}
                pattern="[A-Za-z][A-Za-z0-9]*"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="create-project-description">Mô tả</FieldLabel>
              <Input
                id="create-project-description"
                name="description"
                placeholder="Không bắt buộc"
              />
            </Field>
          </FieldGroup>
          {createProjectMutation.error && (
            <p role="alert" className="text-sm text-destructive">
              {createProjectMutation.error.message}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={createProjectMutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={createProjectMutation.isPending}>
              {createProjectMutation.isPending ? "Đang tạo..." : "Tạo dự án"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
