import type {
  Label,
  ProjectStatus,
  ProjectView,
  ViewFilters,
} from "@/api/types/projects";
import type { User } from "@/api/types/users";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  SelectField,
  type SelectOption,
} from "@/components/common/select-field";
import { ViewTypeControl, type ViewType } from "./view-type-control";
import { priorities } from "@/constants/task-priorities";

function dateTimeInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function ViewFilterForm({
  views,
  viewId,
  onSelectView,
  viewType,
  onViewTypeChange,
  filters,
  onChange,
  statuses,
  labels,
  members,
}: {
  views: ProjectView[];
  viewId: string;
  onSelectView: (view: ProjectView | undefined) => void;
  viewType: ViewType;
  onViewTypeChange: (viewType: ViewType) => void;
  filters: ViewFilters;
  onChange: (next: ViewFilters) => void;
  statuses: ProjectStatus[];
  labels: Label[];
  members: User[];
}) {
  const change = onChange;
  const toggle = (
    values: string[] | undefined,
    value: string,
    checked: boolean,
  ) =>
    checked
      ? [...(values ?? []), value]
      : (values ?? []).filter((id) => id !== value);
  const viewOptions: SelectOption[] = [
    { value: "", label: "Bộ lọc mới" },
    ...views.map((view) => ({
      value: view.id,
      label: `${view.name}${view.is_private ? " (riêng tư)" : ""}`,
    })),
  ];
  const dueOptions: SelectOption[] = [
    { value: "", label: "Tất cả" },
    { value: "overdue", label: "Quá hạn" },
    { value: "today", label: "Hôm nay" },
    { value: "week", label: "Tuần này" },
    { value: "none", label: "Không có hạn" },
  ];

  return (
    <FieldGroup>
      <Field>
        <FieldLabel>Bộ lọc đã lưu</FieldLabel>
        <SelectField
          options={viewOptions}
          value={viewId}
          onValueChange={(id) => {
            const view = views.find((item) => item.id === id);
            onSelectView(view);
          }}
          label="Bộ lọc đã lưu"
          className="w-full sm:max-w-64"
        />
      </Field>
      <Field>
        <FieldLabel>Kiểu hiển thị</FieldLabel>
        <ViewTypeControl value={viewType} onChange={onViewTypeChange} />
      </Field>
      <Field>
        <FieldLabel htmlFor="view-search">Tìm công việc</FieldLabel>
        <Input
          id="view-search"
          maxLength={200}
          value={filters.q ?? ""}
          onChange={(event) => change({ ...filters, q: event.target.value })}
        />
      </Field>
      <FieldSet>
        <FieldLegend>Trạng thái</FieldLegend>
        <div className="flex flex-wrap gap-4">
          {statuses.map((status) => (
            <label key={status.id} className="flex items-center gap-2">
              <Checkbox
                checked={filters.status_ids?.includes(status.id) ?? false}
                onCheckedChange={(checked) =>
                  change({
                    ...filters,
                    status_ids: toggle(filters.status_ids, status.id, checked),
                  })
                }
              />
              {status.name}
            </label>
          ))}
        </div>
      </FieldSet>
      <FieldSet>
        <FieldLegend>Nhãn</FieldLegend>
        <div className="flex flex-wrap gap-4">
          {labels.map((label) => (
            <label key={label.id} className="flex items-center gap-2">
              <Checkbox
                checked={filters.label_ids?.includes(label.id) ?? false}
                onCheckedChange={(checked) =>
                  change({
                    ...filters,
                    label_ids: toggle(filters.label_ids, label.id, checked),
                  })
                }
              />
              {label.name}
            </label>
          ))}
        </div>
      </FieldSet>
      <FieldSet>
        <FieldLegend>Người thực hiện</FieldLegend>
        <div className="flex flex-wrap gap-4">
          {members.map((member) => (
            <label key={member.id} className="flex items-center gap-2">
              <Checkbox
                checked={filters.assignee_ids?.includes(member.id) ?? false}
                onCheckedChange={(checked) =>
                  change({
                    ...filters,
                    assignee_ids: toggle(
                      filters.assignee_ids,
                      member.id,
                      checked,
                    ),
                  })
                }
              />
              {member.full_name}
            </label>
          ))}
          <label className="flex items-center gap-2">
            <Checkbox
              checked={filters.unassigned ?? false}
              onCheckedChange={(checked) =>
                change({ ...filters, unassigned: checked })
              }
            />
            Chưa phân công
          </label>
        </div>
      </FieldSet>
      <FieldSet>
        <FieldLegend>Ưu tiên</FieldLegend>
        <div className="flex flex-wrap gap-4">
          {priorities.map((priority) => (
            <label key={priority.value} className="flex items-center gap-2">
              <Checkbox
                checked={filters.priorities?.includes(priority.value) ?? false}
                onCheckedChange={(checked) =>
                  change({
                    ...filters,
                    priorities: checked
                      ? [...(filters.priorities ?? []), priority.value]
                      : (filters.priorities ?? []).filter(
                          (item) => item !== priority.value,
                        ),
                  })
                }
              />
              {priority.label}
            </label>
          ))}
        </div>
      </FieldSet>
      <Field>
        <FieldLabel>Hạn chót</FieldLabel>
        <SelectField
          options={dueOptions}
          value={filters.due ?? ""}
          onValueChange={(next) =>
            change({
              ...filters,
              due: (next || null) as ViewFilters["due"],
            })
          }
          label="Hạn chót"
          className="w-full sm:max-w-56"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="view-due-from">Hạn từ</FieldLabel>
        <Input
          id="view-due-from"
          type="datetime-local"
          value={dateTimeInput(filters.due_from)}
          onChange={(event) =>
            change({
              ...filters,
              due_from: event.target.value
                ? new Date(event.target.value).toISOString()
                : null,
            })
          }
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="view-due-to">Hạn đến</FieldLabel>
        <Input
          id="view-due-to"
          type="datetime-local"
          value={dateTimeInput(filters.due_to)}
          onChange={(event) =>
            change({
              ...filters,
              due_to: event.target.value
                ? new Date(event.target.value).toISOString()
                : null,
            })
          }
        />
      </Field>
      <label className="flex items-center gap-2">
        <Checkbox
          checked={filters.include_archived ?? false}
          onCheckedChange={(checked) =>
            change({ ...filters, include_archived: checked })
          }
        />
        Gồm công việc lưu trữ
      </label>
    </FieldGroup>
  );
}
