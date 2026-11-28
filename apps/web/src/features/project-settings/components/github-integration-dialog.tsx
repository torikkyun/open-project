import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Info, RefreshCw } from "lucide-react";

import type { Project, ProjectUpdate } from "@/api/types/projects";
import { updateProject } from "@/api/endpoints/projects";
import { apiUrl } from "@/api/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

const webhookUrl = apiUrl("/integrations/github/webhook");

function createSecret() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

export function GithubIntegrationDialog({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [repo, setRepo] = useState(project.github_repo ?? "");
  const [secret, setSecret] = useState("");
  const [copied, setCopied] = useState(false);
  const mutation = useMutation({
    mutationFn: (body: ProjectUpdate) => updateProject(project.id, body),
    onSuccess: (updatedProject) => {
      queryClient.setQueryData<Project[]>(["projects"], (projects) =>
        projects?.map((item) =>
          item.id === updatedProject.id ? updatedProject : item,
        ),
      );
      onOpenChange(false);
    },
  });

  useEffect(() => {
    if (!open) return;
    setRepo(project.github_repo ?? "");
    setSecret("");
    setCopied(false);
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, project.github_repo]);

  function submit() {
    const body: ProjectUpdate = {
      github_repo: repo.trim() || null,
    };
    const nextSecret = secret.trim();
    if (nextSecret) body.github_webhook_secret = nextSecret;
    mutation.mutate(body);
  }

  function copyWebhookUrl() {
    void navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tích hợp GitHub</DialogTitle>
          <DialogDescription>
            Kết nối kho GitHub để tự động cập nhật công việc từ webhook. Chỉ chủ
            sở hữu dự án thay đổi được cấu hình này.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Trạng thái webhook</span>
          <Badge
            variant={project.github_webhook_enabled ? "default" : "outline"}
          >
            {project.github_webhook_enabled ? "Đã bật" : "Chưa bật"}
          </Badge>
          {project.github_repo && (
            <Badge variant="secondary" className="font-mono">
              {project.github_repo}
            </Badge>
          )}
        </div>

        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="github-repo">Kho GitHub</FieldLabel>
            <Input
              id="github-repo"
              value={repo}
              onChange={(event) => setRepo(event.target.value)}
              placeholder="owner/repo"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            <FieldDescription>
              Để trống rồi lưu để ngắt kết nối với kho hiện tại.
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="github-secret">Mã bí mật webhook</FieldLabel>
            <InputGroup>
              <InputGroupInput
                id="github-secret"
                type="password"
                value={secret}
                onChange={(event) => setSecret(event.target.value)}
                placeholder="Nhập hoặc tạo mã bí mật mới"
                autoComplete="new-password"
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  onClick={() => setSecret(createSecret())}
                >
                  <RefreshCw data-icon="inline-start" />
                  Tạo mã
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <FieldDescription>
              Mã bí mật chỉ được gửi lên một lần và không hiển thị lại. Để trống
              nếu không muốn đổi mã hiện tại.
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="github-webhook-url">
              URL webhook
            </FieldLabel>
            <InputGroup>
              <InputGroupInput
                id="github-webhook-url"
                readOnly
                value={webhookUrl}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton type="button" onClick={copyWebhookUrl}>
                  {copied ? (
                    <Check data-icon="inline-start" />
                  ) : (
                    <Copy data-icon="inline-start" />
                  )}
                  {copied ? "Đã sao chép" : "Sao chép"}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <FieldDescription>
              Dán URL này vào phần webhook của kho GitHub.
            </FieldDescription>
          </Field>
        </FieldGroup>

        <Alert>
          <Info aria-hidden="true" />
          <AlertTitle>Hướng dẫn bật webhook</AlertTitle>
          <AlertDescription>
            <ol className="flex list-decimal flex-col gap-1 pl-4">
              <li>Mở Settings → Webhooks trong kho GitHub.</li>
              <li>Dán URL webhook ở trên và chọn content type application/json.</li>
              <li>Nhập đúng mã bí mật vừa tạo.</li>
              <li>Chọn sự kiện Issues.</li>
            </ol>
          </AlertDescription>
        </Alert>

        {mutation.error && (
          <Alert variant="destructive">
            <AlertDescription>{mutation.error.message}</AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button type="button" disabled={mutation.isPending} onClick={submit}>
            {mutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
