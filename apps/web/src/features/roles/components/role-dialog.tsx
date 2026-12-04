import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { RoleDraft } from "@/features/roles/hooks/use-roles"

export function RoleDialog({
  draft,
  onChange,
  onClose,
  onSave,
}: {
  draft: RoleDraft | null
  onChange: (draft: RoleDraft) => void
  onClose: () => void
  onSave: (draft: RoleDraft) => void
}) {
  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (draft) onSave(draft)
  }

  return (
    <Dialog open={draft !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {draft && (
          <form onSubmit={submit}>
            <DialogHeader>
              <DialogTitle>{draft.id ? "Sửa role" : "Tạo role"}</DialogTitle>
              <DialogDescription>Quyền áp dụng cho thành viên dự án được gán role này.</DialogDescription>
            </DialogHeader>
            <FieldGroup className="py-4">
              <Field>
                <FieldLabel htmlFor="role-key">Key</FieldLabel>
                <Input
                  id="role-key"
                  value={draft.key}
                  disabled={!!draft.id}
                  onChange={(event) => onChange({ ...draft, key: event.target.value })}
                  placeholder="reviewer"
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="role-name">Tên</FieldLabel>
                <Input
                  id="role-name"
                  value={draft.name}
                  onChange={(event) => onChange({ ...draft, name: event.target.value })}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="role-description">Mô tả</FieldLabel>
                <Input
                  id="role-description"
                  value={draft.description}
                  onChange={(event) => onChange({ ...draft, description: event.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="role-permissions">Quyền</FieldLabel>
                <Textarea
                  id="role-permissions"
                  value={draft.permissions}
                  onChange={(event) => onChange({ ...draft, permissions: event.target.value })}
                  rows={3}
                  placeholder="task.edit, file.upload"
                />
                <FieldDescription>Cách nhau bằng dấu phẩy.</FieldDescription>
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Hủy
              </Button>
              <Button type="submit">Lưu</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
