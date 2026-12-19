import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  className?: string;
}

export function PasswordInput({
  value,
  onChange,
  placeholder,
  required,
  minLength,
  className,
}: PasswordInputProps): React.JSX.Element {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="relative">
      <input
        type={showPassword ? "text" : "password"}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
        placeholder={placeholder}
        className={cn(
          "w-full h-11 px-4 pr-12 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink",
          className,
        )}
      />
      <button
        type="button"
        onClick={() => {
          setShowPassword((prev) => !prev);
        }}
        className="absolute inset-y-0 end-3 flex items-center text-muted-foreground hover:text-foreground"
        aria-label={showPassword ? "Hide password" : "Show password"}
      >
        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
