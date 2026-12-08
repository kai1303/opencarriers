import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes, ReactNode } from 'react';
// Source-owned shadcn-style variants, with no runtime class helper dependency.
export function cn(...values:(string|false|null|undefined)[]){return values.filter(Boolean).join(' ')}
const variants={default:'os-primary',outline:'os-outline',ghost:'os-ghost',destructive:'os-destructive'} as const;
const sizes={default:'os-btn-md',sm:'os-btn-sm',icon:'os-btn-icon'} as const;
export type ButtonProps=ButtonHTMLAttributes<HTMLButtonElement>&{variant?:keyof typeof variants;size?:keyof typeof sizes};
export const Button = forwardRef<HTMLButtonElement,ButtonProps>(({className,variant,size,type='button',...props},ref)=><button ref={ref} type={type} className={cn(cn('os-button',variants[variant??'default'],sizes[size??'default']),className)} {...props}/>);
Button.displayName='Button';
export const Input = forwardRef<HTMLInputElement,InputHTMLAttributes<HTMLInputElement>>(({className,...props},ref)=><input ref={ref} className={cn('os-input',className)} {...props}/>);
Input.displayName='Input';
export const Textarea = forwardRef<HTMLTextAreaElement,TextareaHTMLAttributes<HTMLTextAreaElement>>(({className,...props},ref)=><textarea ref={ref} className={cn('os-input os-textarea',className)} {...props}/>);
Textarea.displayName='Textarea';
export const Select = forwardRef<HTMLSelectElement,SelectHTMLAttributes<HTMLSelectElement>>(({className,...props},ref)=><select ref={ref} className={cn('os-input',className)} {...props}/>);
Select.displayName='Select';
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="os-field"><span>{label}</span>{children}</label>}
export function Section({title,children}:{title:string;children:ReactNode}){return <section className="os-section"><h2>{title}</h2>{children}</section>}
export function Badge({children}:{children:ReactNode}){return <span className="os-badge">{children}</span>}
