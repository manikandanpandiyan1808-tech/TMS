import React from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface HeaderProps extends React.HTMLAttributes<HTMLElement> {
    title?: string;
    titleNode?: React.ReactNode;
    isAdmin?: boolean;
    children?: React.ReactNode;
    /** Optional classes for the inner content row (e.g. to match a page container). */
    contentClassName?: string;
    /* Button props */
    actionLabel?: string;
    onActionClick?: () => void;
    actionVariant?: React.ComponentProps<typeof Button>["variant"];
    actionIcon?: React.ReactNode;
}

export default function Header({
    title,
    titleNode,
    isAdmin = true,
    className,
    contentClassName,
    children,
    actionLabel,
    onActionClick,
    actionVariant = "default",
    actionIcon,
    ...props
}: HeaderProps) {
    return (
        <header
            className={cn(
                "flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-background px-3 sm:px-4",
                className
            )}
            {...props}
        >
            <div className={cn("flex min-w-0 w-full items-center justify-between gap-2", contentClassName)}>
                <div className="flex min-w-0 items-center">
                    {isAdmin && (
                        <>
                            <SidebarTrigger className="ml-0 shrink-0 sm:ml-1" />
                            <Separator
                                orientation="vertical"
                                className="mr-2 h-5 shrink-0 data-[orientation=vertical]:h-5 sm:mr-3"
                            />
                        </>
                    )}

                    {titleNode ? (
                        <div className="flex min-w-0 items-center gap-1 truncate text-base font-semibold text-slate-800 sm:text-xl dark:text-slate-100">
                            {titleNode}
                        </div>
                    ) : title ? (
                        <h1 className="flex min-w-0 items-center truncate text-base font-semibold animate-fade-in-down sm:text-lg">
                            {title}
                        </h1>
                    ) : null}
                </div>

                {/* Top Right Actions */}
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {children}

                    {/* Top-right Button (renders only if an actionLabel is passed) */}
                    {actionLabel && (
                        <Button
                            variant={actionVariant}
                            size="sm"
                            onClick={onActionClick}
                            className="flex items-center gap-1.5 whitespace-nowrap bg-(--primary-button) px-2.5 text-xs sm:px-3 sm:text-sm"
                        >
                            {actionIcon}
                            {actionLabel}
                        </Button>
                    )}
                </div>
            </div>
        </header>
    );
}