import type { ButtonHTMLAttributes } from "react";

import { primaryButton, secondaryButton, dangerButton } from "./styles";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
};

const variants = {
  primary: primaryButton,
  secondary: secondaryButton,
  danger: dangerButton,
};

export default function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`${variants[variant]} ${className}`}
    />
  );
}
