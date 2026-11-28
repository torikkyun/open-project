import { useEffect, useState } from "react";










import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";


import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";



import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";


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

