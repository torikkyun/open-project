import { useState } from "react";
import { Check, Copy, KeyRound, Plus, Trash2 } from "lucide-react";



import { useApiTokens, useCreateApiToken, useDeleteApiToken } from "@/services/account.service";
import { apiUrl } from "@/api/client";

import { Alert, AlertDescription } from "@/components/ui/alert";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";

import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { formatDate } from "@/utils/dates";

export function ApiTokensCard() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [copied, setCopied] = useState<"token" | "mcp" | null>(null);
  const tokensQuery = useApiTokens();
  const createMutation = useCreateApiToken();
  const deleteMutation = useDeleteApiToken();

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
          <div className="rounded-xl border border-dashed">
            <Empty className="py-6">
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
          </div>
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
                createMutation.mutate(name);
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

