import { useTheme } from "../../hooks/useTheme";
import { Button, type ButtonSize } from "./Button";

type ThemeToggleProps = {
  /** Raised chrome for the floating panel. */
  raised?: boolean;
  /** Translucent chrome for controls on a glass FloatingCard. */
  translucent?: boolean;
  size?: ButtonSize;
  /** Show the current mode as a label that expands on hover/focus. */
  label?: boolean;
  className?: string;
};

export function ThemeToggle({
  raised = false,
  translucent = false,
  size,
  label = false,
  className = "",
}: ThemeToggleProps) {
  const { mode, toggleTheme } = useTheme();
  const dark = mode === "dark";

  return (
    <Button
      raised={raised}
      translucent={translucent}
      size={size}
      icon={dark ? "bi-moon-stars" : "bi-sun"}
      label={dark ? "暗色" : "亮色"}
      expandLabel={label}
      iconOnly={!label}
      onClick={toggleTheme}
      title={dark ? "切換為亮色模式" : "切換為暗色模式"}
      className={className}
    />
  );
}
