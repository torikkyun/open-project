import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Check,
  Copy,
  ImagePlus,
  KeyRound,
  Plus,
  Trash2,
} from "lucide-react";

import type { ApiToken, User } from "@/api/types/users";
import { assetUrl } from "@/api/client";
import { updateProfile } from "@/api/endpoints/users";
import { createApiToken, deleteApiToken, listApiTokens } from "@/api/endpoints/api-tokens";
import { apiUrl } from "@/api/client";
import { useAuth } from "@/context/auth-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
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
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import {
  onThemeChange,
  readTheme,
  writeTheme,
  type Theme,
} from "@/lib/theme";

const allowedAvatarTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const maxAvatarSize = 5 * 1024 * 1024;
const apiTokenQueryKey = ["api-tokens"];

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("vi-VN");
}

export const Route = createFileRoute("/_app/settings")({
  component: SettingsPage,
});

function ProfileCard({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState(user.full_name);
  const [avatar, setAvatar] = useState<File>();
  const [avatarPreview, setAvatarPreview] = useState<string>();
  const [fileError, setFileError] = useState<string>();
  const mutation = useMutation({
    mutationFn: () => updateProfile(fullName.trim(), avatar),
    onSuccess: (nextUser) => {
      queryClient.setQueryData<User>(["auth", "currentUser"], nextUser);
      setAvatar(undefined);
      setFileError(undefined);
      if (fileRef.current) fileRef.current.value = "";
    },
  });

  useEffect(() => {
    if (!avatar) {
      setAvatarPreview(undefined);
      return;
    }
    const preview = URL.createObjectURL(avatar);
    setAvatarPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [avatar]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate();
  }

  function selectAvatar(file: File | undefined) {
    if (!file) return;
    if (!allowedAvatarTypes.includes(file.type)) {
      setAvatar(undefined);
      setFileError("Vui lòng chọn ảnh JPEG, PNG, WebP hoặc GIF.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    if (file.size > maxAvatarSize) {
      setAvatar(undefined);
      setFileError("Ảnh đại diện phải có dung lượng tối đa 5 MB.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setFileError(undefined);
    setAvatar(file);
  }

  const avatarSrc =
    avatarPreview ?? (user.avatar_url ? assetUrl(user.avatar_url) : undefined);

  return (
    <form onSubmit={submit}>
      <Card>
        <CardHeader>
          <CardTitle>Thông tin cá nhân</CardTitle>
          <CardDescription>
            Cập nhật tên hiển thị và ảnh đại diện của bạn.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="avatar-file">Ảnh đại diện</FieldLabel>
              <div className="flex flex-wrap items-center gap-4">
                <Avatar size="lg">
                  {avatarSrc && <AvatarImage src={avatarSrc} alt="" />}
                  <AvatarFallback>
                    {fullName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col items-start gap-2">
                  <input
                    ref={fileRef}
                    id="avatar-file"
                    type="file"
                    accept={allowedAvatarTypes.join(",")}
                    className="sr-only"
                    aria-label="Chọn ảnh đại diện"
                    onChange={(event) =>
                      selectAvatar(event.target.files?.[0])
                    }
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileRef.current?.click()}
                  >
                    <ImagePlus data-icon="inline-start" />
                    Chọn ảnh
                  </Button>
                  <FieldDescription className="max-w-sm">
                    JPEG, PNG, WebP hoặc GIF. Dung lượng tối đa 5 MB.
                    {avatar && (
                      <span className="mt-1 block truncate">
                        Đã chọn: {avatar.name}
                      </span>
                    )}
                  </FieldDescription>
                </div>
              </div>
              {fileError && (
                <p role="alert" className="text-sm text-destructive">
                  {fileError}
                </p>
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="full-name">Họ và tên</FieldLabel>
              <Input
                id="full-name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
                maxLength={160}
                autoComplete="name"
                placeholder="Nhập họ và tên"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="account-email">Email</FieldLabel>
              <Input
                id="account-email"
                type="email"
                value={user.email}
                readOnly
                aria-readonly="true"
              />
              <FieldDescription>
                Email được dùng để đăng nhập và không thể chỉnh sửa tại đây.
              </FieldDescription>
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div aria-live="polite" className="text-sm">
            {mutation.error && (
              <p role="alert" className="text-destructive">
                {mutation.error.message}
              </p>
            )}
            {mutation.isSuccess && (
              <p className="flex items-center gap-2 text-muted-foreground">
                <Check data-icon="inline-start" />
                Đã lưu thông tin cá nhân.
              </p>
            )}
          </div>
          <Button
            type="submit"
            disabled={mutation.isPending || !!fileError || !fullName.trim()}
          >
            {mutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}

function ApiTokensCard() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [copied, setCopied] = useState<"token" | "mcp" | null>(null);
  const tokensQuery = useQuery({
    queryKey: apiTokenQueryKey,
    queryFn: listApiTokens,
  });
  const createMutation = useMutation({
    mutationFn: createApiToken,
    onSuccess: (result) => {
      queryClient.setQueryData<ApiToken[]>(apiTokenQueryKey, (tokens) => [
        ...(tokens ?? []),
        result.item,
      ]);
    },
  });
  const deleteMutation = useMutation({
    mutationFn: deleteApiToken,
    onSuccess: (_result, tokenId) => {
      queryClient.setQueryData<ApiToken[]>(apiTokenQueryKey, (tokens) =>
        tokens?.filter((token) => token.id !== tokenId),
      );
    },
  });

  const tokens = tokensQuery.data ?? [];
  const created = createMutation.data;
  const mcpUrl = apiUrl("/mcp");

  function openDialog() {
    createMutation.reset();
    deleteMutation.reset();
    setCopied(null);
    setDialogOpen(true);
  }

  function copy(value: string, target: "token" | "mcp") {
    void navigator.clipboard.writeText(value);
    setCopied(target);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>API token</CardTitle>
        <CardDescription>
          Dùng token để xác thực công cụ bên ngoài và client MCP. Token chỉ hiển
          thị một lần khi tạo.
        </CardDescription>
        <CardAction>
          <Button size="sm" onClick={openDialog}>
            <Plus data-icon="inline-start" />
            Tạo token
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="mcp-url">MCP server</FieldLabel>
            <InputGroup>
              <InputGroupInput id="mcp-url" readOnly value={mcpUrl} />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  onClick={() => copy(mcpUrl, "mcp")}
                >
                  {copied === "mcp" ? (
                    <Check data-icon="inline-start" />
                  ) : (
                    <Copy data-icon="inline-start" />
                  )}
                  {copied === "mcp" ? "Đã sao chép" : "Sao chép"}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <FieldDescription>
              Máy chủ JSON-RPC dùng chung token bên dưới để xác thực.
            </FieldDescription>
          </Field>
        </FieldGroup>

        <Separator />

        {tokensQuery.isPending ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            Đang tải API token...
          </p>
        ) : tokensQuery.error ? (
          <Alert variant="destructive">
            <AlertDescription>{tokensQuery.error.message}</AlertDescription>
          </Alert>
        ) : tokens.length ? (
          <ItemGroup>
            {tokens.map((token) => (
              <Item key={token.id} variant="outline" size="sm">
                <ItemMedia variant="icon">
                  <KeyRound aria-hidden="true" />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{token.name}</ItemTitle>
                  <ItemDescription>
                    Tạo {formatDate(token.created_at)} ·{" "}
                    {token.last_used_at
                      ? `Dùng lần cuối ${formatDate(token.last_used_at)}`
                      : "Chưa dùng"}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Thu hồi ${token.name}`}
                    title="Thu hồi token"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(token.id)}
                  >
                    <Trash2 />
                  </Button>
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        ) : (
          <Empty className="border border-dashed py-6">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <KeyRound aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Chưa có API token.</EmptyTitle>
              <EmptyDescription>
                Tạo token đầu tiên để kết nối công cụ bên ngoài.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {deleteMutation.error && (
          <Alert variant="destructive">
            <AlertDescription>{deleteMutation.error.message}</AlertDescription>
          </Alert>
        )}
      </CardContent>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            createMutation.reset();
            deleteMutation.reset();
            setCopied(null);
          }
        }}
      >
        <DialogContent>
          {created ? (
            <>
              <DialogHeader>
                <DialogTitle>Đã tạo API token</DialogTitle>
                <DialogDescription>
                  Sao chép token ngay. Token sẽ không hiển thị lại sau khi đóng
                  hộp thoại.
                </DialogDescription>
              </DialogHeader>
              <Alert>
                <KeyRound aria-hidden="true" />
                <AlertDescription>
                  Lưu token ở nơi an toàn. Nếu làm mất, hãy thu hồi và tạo token
                  mới.
                </AlertDescription>
              </Alert>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="created-api-token">
                    Token của {created.item.name}
                  </FieldLabel>
                  <InputGroup>
                    <InputGroupInput
                      id="created-api-token"
                      readOnly
                      value={created.token}
                      className="font-mono"
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        type="button"
                        onClick={() => copy(created.token, "token")}
                      >
                        {copied === "token" ? (
                          <Check data-icon="inline-start" />
                        ) : (
                          <Copy data-icon="inline-start" />
                        )}
                        {copied === "token" ? "Đã sao chép" : "Sao chép"}
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                </Field>
              </FieldGroup>
              <DialogFooter>
                <Button type="button" onClick={() => setDialogOpen(false)}>
                  Đóng
                </Button>
              </DialogFooter>
            </>
          ) : (
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                const name = String(data.get("name") ?? "").trim();
                if (!name) return;
                createMutation.mutate({ name });
              }}
            >
              <DialogHeader>
                <DialogTitle>Tạo API token</DialogTitle>
                <DialogDescription>
                  Đặt tên để nhận biết token đang dùng ở đâu.
                </DialogDescription>
              </DialogHeader>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="api-token-name">Tên token</FieldLabel>
                  <Input
                    id="api-token-name"
                    name="name"
                    required
                    maxLength={80}
                    placeholder="Ví dụ: CI pipeline"
                  />
                  <FieldDescription>
                    Tên gợi nhớ cho công cụ hoặc môi trường sử dụng token.
                  </FieldDescription>
                </Field>
              </FieldGroup>
              {createMutation.error && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {createMutation.error.message}
                  </AlertDescription>
                </Alert>
              )}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={createMutation.isPending}
                  onClick={() => setDialogOpen(false)}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Đang tạo..." : "Tạo token"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function AppSettingsCard() {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    setTheme(readTheme());
    return onThemeChange(() => setTheme(readTheme()));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cài đặt ứng dụng</CardTitle>
        <CardDescription>
          Tùy chọn lưu trên trình duyệt này, chưa đồng bộ theo tài khoản.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field orientation="responsive">
            <FieldLabel htmlFor="app-theme">Giao diện</FieldLabel>
            <NativeSelect
              id="app-theme"
              value={theme}
              onChange={(event) => writeTheme(event.target.value as Theme)}
              className="min-w-40"
            >
              <NativeSelectOption value="system">
                Theo hệ thống
              </NativeSelectOption>
              <NativeSelectOption value="light">Sáng</NativeSelectOption>
              <NativeSelectOption value="dark">Tối</NativeSelectOption>
            </NativeSelect>
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function SettingsPage() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <main className="min-h-svh bg-muted/20 p-4 pt-14 sm:p-6 md:pt-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="shrink-0">
          <h1 className="text-xl font-semibold">Cài đặt</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Quản lý thông tin cá nhân dùng trong không gian làm việc.
          </p>
        </div>

        <ProfileCard user={user} />
        <ApiTokensCard />
        <AppSettingsCard />
      </div>
    </main>
  );
}
