import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ 
  variant = 'primary', 
  size = 'md', 
  className = '', 
  children, 
  ...props 
}) => {
  const baseStyles = "inline-flex items-center justify-center font-bold transition-all transform active:scale-95 focus:outline-none focus:ring-4 focus:ring-offset-0 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const rounded = "rounded-full";

  const variants = {
    // Updated shadow to match #bc0f2c (approx 188, 15, 44)
    primary: "bg-brand-500 text-white hover:bg-brand-600 focus:ring-brand-200 shadow-[0_4px_14px_0_rgba(188,15,44,0.39)] hover:shadow-[0_6px_20px_rgba(188,15,44,0.23)] border border-transparent",
    secondary: "bg-white text-neutral-text border border-brand-100 hover:bg-brand-50 focus:ring-brand-100 shadow-sm hover:shadow-md hover:text-brand-600",
    danger: "bg-red-600 text-white hover:bg-red-700 focus:ring-red-100 shadow-sm",
    ghost: "bg-transparent text-neutral-sub hover:bg-brand-50 hover:text-brand-600 focus:ring-brand-100",
  };

  const sizes = {
    sm: "px-4 py-1.5 text-xs",
    md: "px-6 py-2.5 text-sm",
    lg: "px-8 py-4 text-base",
  };

  return (
    <button 
      className={`${baseStyles} ${rounded} ${variants[variant]} ${sizes[size]} ${className}`} 
      {...props}
    >
      {children}
    </button>
  );
};