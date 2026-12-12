export function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  ...props
}) {
  const variantClasses = {
    primary:
      "bg-[#173B57] text-white border border-transparent hover:bg-[#102B40] shadow-[0_1px_2px_rgba(16,43,64,0.12)]",
    teal:
      "bg-[#287C78] text-white border border-transparent hover:bg-[#1F6360] shadow-[0_1px_2px_rgba(40,124,120,0.16)]",
    secondary:
      "bg-white text-[#173B57] border border-[#E5EAF0] hover:border-[#CBD5E1] hover:bg-[#F5F7FA] shadow-[0_1px_2px_rgba(16,43,64,0.03)]",
    ghost:
      "bg-transparent text-[#263746] border border-transparent hover:bg-[#EBF1F6] hover:text-[#173B57]",
    danger:
      "bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA] hover:bg-[#FEE4E2]"
  };

  const sizeClasses = {
    sm: "h-8 px-3 text-xs",
    md: "h-9 px-3.5 text-sm",
    lg: "h-10 px-4 text-sm",
    icon: "h-9 w-9 p-0"
  };

  return (
    <button
      type={type}
      className={`ea-btn ${variantClasses[variant] || variantClasses.primary} ${
        sizeClasses[size] || sizeClasses.md
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
