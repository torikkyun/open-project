import { useEffect, useState } from "react";


import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";


import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";


import { SelectField } from "@/components/common/select-field";


import { onThemeChange, readTheme, writeTheme, type Theme } from "@/lib/theme";


export function AppSettingsCard() {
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
            <FieldLabel>Giao diện</FieldLabel>
            <SelectField
              options={[
                { value: "system", label: "Theo hệ thống" },
                { value: "light", label: "Sáng" },
                { value: "dark", label: "Tối" },
              ]}
              value={theme}
              onValueChange={(next) => {
                if (!next) return;
                const value = next as Theme;
                setTheme(value);
                writeTheme(value);
              }}
              label="Giao diện"
              className="min-w-40"
            />
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
