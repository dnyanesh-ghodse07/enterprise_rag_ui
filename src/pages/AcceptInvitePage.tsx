/**
 * Public page reached from an invite link: /accept-invite?token=...
 *
 * 1. Previews the invitation (organization, email, role)
 * 2. Invitee chooses a name + password
 * 3. Account is created in the inviting organization and the user is signed in
 */

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { AlertCircle, ArrowRight, Building2, Eye, EyeOff, Lock, Mail, Sparkles, User } from "lucide-react";

import { acceptInvitation, previewInvitation } from "../api/client";
import { ThemeToggle } from "../components/theme-toggle";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Spinner } from "../components/ui/spinner";
import type { InvitationPreview } from "../types";

export default function AcceptInvitePage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    // Keep the token in state, then strip it from the address bar so it
    // doesn't linger in browser history or leak via the Referer header.
    const [token] = useState(() => searchParams.get("token") ?? "");

    const [preview, setPreview] = useState<InvitationPreview | null>(null);
    const [isLoadingPreview, setIsLoadingPreview] = useState(() => Boolean(token));
    const [linkError, setLinkError] = useState<string | null>(() =>
        token ? null : "This invite link is missing its token. Ask your admin to send it again.",
    );

    const [fullName, setFullName] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!token) return;
        window.history.replaceState(null, "", "/accept-invite");
        previewInvitation(token)
            .then(setPreview)
            .catch((err: unknown) =>
                setLinkError(err instanceof Error ? err.message : "This invitation link is invalid or has expired."),
            )
            .finally(() => setIsLoadingPreview(false));
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!fullName.trim()) return setError("Please enter your name.");
        if (password.length < 8) return setError("Password must be at least 8 characters long.");
        if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
            return setError("Password needs an uppercase letter, a lowercase letter and a digit.");
        }
        if (password !== confirmPassword) return setError("Passwords do not match.");

        setIsSubmitting(true);
        try {
            await acceptInvitation({ token, full_name: fullName.trim(), password });
            localStorage.removeItem("current_user"); // drop any cached profile from a previous account
            navigate("/chat/conversations", { replace: true });
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Could not accept the invitation.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="relative min-h-svh w-full flex items-center justify-center px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] bg-background overflow-hidden">
            <div className="absolute top-4 right-4 z-20">
                <ThemeToggle />
            </div>
            <div className="pointer-events-none absolute -top-40 -left-40 size-96 rounded-full bg-primary/15 blur-[120px]" />
            <div className="pointer-events-none absolute -bottom-40 -right-40 size-96 rounded-full bg-purple-500/15 blur-[120px]" />

            <div className="w-full max-w-md relative z-10">
                <div className="flex flex-col items-center text-center mb-6">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary to-purple-600 text-primary-foreground shadow-md mb-3 ring-4 ring-primary/10">
                        <Sparkles className="size-6" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">Rio AI</h1>
                </div>

                <Card className="border-border/80 bg-card/90 backdrop-blur-md shadow-xl overflow-hidden">
                    {isLoadingPreview ? (
                        <CardContent className="p-10 flex justify-center">
                            <Spinner className="size-6" />
                        </CardContent>
                    ) : linkError || !preview ? (
                        <>
                            <CardHeader className="p-6">
                                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                                    <AlertCircle className="size-5 text-destructive" /> Invitation unavailable
                                </CardTitle>
                                <CardDescription className="text-xs">{linkError}</CardDescription>
                            </CardHeader>
                            <CardFooter className="p-4 bg-muted/40 border-t border-border/50">
                                <Button variant="outline" className="w-full text-xs" onClick={() => navigate("/login")}>
                                    Go to sign in
                                </Button>
                            </CardFooter>
                        </>
                    ) : (
                        <>
                            <CardHeader className="space-y-1 p-6 pb-4 border-b border-border/50">
                                <CardTitle className="text-lg font-semibold tracking-tight flex items-center gap-2">
                                    <Building2 className="size-5 text-primary" /> Join {preview.tenant_name}
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    You've been invited as <span className="font-semibold capitalize">{preview.role}</span>.
                                    Set up your account to continue.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-6 pt-5">
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {error && (
                                        <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2.5">
                                            <AlertCircle className="size-4 shrink-0 mt-0.5" />
                                            <span className="leading-snug">{error}</span>
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <Label htmlFor="email" className="text-xs font-medium">Email</Label>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                                            <Input id="email" value={preview.email} readOnly disabled className="pl-9 h-11 text-base sm:h-10 sm:text-sm" />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="fullName" className="text-xs font-medium">Full Name</Label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                                            <Input
                                                id="fullName"
                                                autoFocus
                                                required
                                                placeholder="Your name"
                                                value={fullName}
                                                onChange={(e) => setFullName(e.target.value)}
                                                disabled={isSubmitting}
                                                className="pl-9 h-11 text-base sm:h-10 sm:text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="password" className="text-xs font-medium">Password</Label>
                                            <div className="relative">
                                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                                                <Input
                                                    id="password"
                                                    type={showPassword ? "text" : "password"}
                                                    required
                                                    minLength={8}
                                                    placeholder="Min 8 characters"
                                                    autoComplete="new-password"
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    disabled={isSubmitting}
                                                    className="pl-9 pr-8 h-11 text-base sm:h-10 sm:text-sm"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
                                                    tabIndex={-1}
                                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                                >
                                                    {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="confirmPassword" className="text-xs font-medium">Confirm Password</Label>
                                            <div className="relative">
                                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                                                <Input
                                                    id="confirmPassword"
                                                    type={showPassword ? "text" : "password"}
                                                    required
                                                    minLength={8}
                                                    placeholder="Re-type password"
                                                    autoComplete="new-password"
                                                    value={confirmPassword}
                                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                                    disabled={isSubmitting}
                                                    className="pl-9 h-11 text-base sm:h-10 sm:text-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <Button type="submit" disabled={isSubmitting} className="w-full h-11 sm:h-10 text-sm font-semibold gap-2 mt-2">
                                        {isSubmitting ? <Spinner className="size-4" /> : <ArrowRight className="size-4" />}
                                        {isSubmitting ? "Joining..." : `Join ${preview.tenant_name}`}
                                    </Button>
                                </form>
                            </CardContent>
                            <CardFooter className="p-4 bg-muted/40 border-t border-border/50 text-center justify-center">
                                <p className="text-xs text-muted-foreground">
                                    Already have an account?{" "}
                                    <button type="button" onClick={() => navigate("/login")} className="font-semibold text-primary hover:underline underline-offset-2">
                                        Sign in
                                    </button>
                                </p>
                            </CardFooter>
                        </>
                    )}
                </Card>
            </div>
        </div>
    );
}
