import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { User } from "@/api/types/users";
import { LoginForm } from "./login-form";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  currentUser: vi.fn(),
}));
vi.mock("@/api/endpoints/auth", () => ({ login: mocks.login }));
vi.mock("@/api/endpoints/users", () => ({ currentUser: mocks.currentUser }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...props }: React.ComponentProps<"a">) => (
    <a {...props} href="/reset">
      {children}
    </a>
  ),
}));

const user: User = {
  id: "user",
  email: "an@congty.com",
  full_name: "An",
  avatar_url: null,
  role: "employee",
  is_active: true,
  created_at: new Date().toISOString(),
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.login.mockResolvedValue(undefined);
  mocks.currentUser.mockResolvedValue(user);
});

async function submit(email = "an@congty.com", password = "matkhau") {
  const onAuthenticated = vi.fn();
  const events = userEvent.setup();
  render(<LoginForm onAuthenticated={onAuthenticated} />);
  await events.type(screen.getByLabelText("Email"), email);
  await events.type(screen.getByLabelText("Mật khẩu"), password);
  await events.click(screen.getByRole("button", { name: "Đăng nhập" }));
  return onAuthenticated;
}

test("signs in with the typed credentials and reports the session user", async () => {
  const onAuthenticated = await submit();
  expect(mocks.login).toHaveBeenCalledWith("an@congty.com", "matkhau");
  expect(mocks.currentUser).toHaveBeenCalled();
  expect(onAuthenticated).toHaveBeenCalledWith(user);
});

test("shows the API error and lets the user retry", async () => {
  mocks.login.mockRejectedValueOnce(
    new Error("Email hoặc mật khẩu không đúng."),
  );
  const onAuthenticated = await submit("an@congty.com", "sai");

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Email hoặc mật khẩu không đúng.",
  );
  expect(onAuthenticated).not.toHaveBeenCalled();
  expect(
    screen.getByRole("button", { name: "Đăng nhập" }).hasAttribute("disabled"),
  ).toBe(false);
});

test("the password toggle reveals the value without submitting", async () => {
  const events = userEvent.setup();
  render(<LoginForm onAuthenticated={vi.fn()} />);
  const password = screen.getByLabelText("Mật khẩu");
  expect(password.getAttribute("type")).toBe("password");
  await events.click(screen.getByRole("button", { name: "Hiện mật khẩu" }));
  expect(password.getAttribute("type")).toBe("text");
  const hide = screen.getByRole("button", { name: "Ẩn mật khẩu" });
  expect(hide.getAttribute("aria-pressed")).toBe("true");
  expect(mocks.login).not.toHaveBeenCalled();
});
