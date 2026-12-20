import React from 'react';

type ButtonVariant = 'default' | 'inverted';
type ButtonSize = 'normal' | 'micro';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  active?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'default',
  size = 'normal',
  active = false,
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  const classes = [
    'btn-noir',
    size === 'micro' ? 'btn-micro' : '',
    active ? 'active' : variant === 'inverted' ? 'btn-noir-inverted' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
};
