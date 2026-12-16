/**
 * Team page (admins only): invite people to the organization,
 * manage pending invitations, and change member roles / access.
 *
 * There is no email service yet, so after creating an invitation the admin
 * gets a one-time link to copy and share. The token cannot be retrieved again.
 */

import { useEffect, useState } from "react";
import {
    AlertCircle,
    Check,
    Copy,
    Link2,
    Mail,
    ShieldAlert,
    UserPlus,
    Users,
    X,
} from "lucide-react";

import {
    buildInviteLink,
    createInvitation,
    getCurrentUser,
    listInvitations,
    listMembers,
    revokeInvitation,
    updateMember,
} from "../api/client";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Spinner } from "../components/ui/spinner";
import { useClipboard } from "../hooks/use-clipboard";
import { formatDate } from "../lib/formatters";
import type { Invitation, InvitationCreated, MemberRole, User } from "../types";

const ROLES: { value: MemberRole; label: string; hint: string }[] = [
    { value: "viewer", label: "Viewer", hint: "Can search and chat" },
    { value: "editor", label: "Editor", hint: "Can also upload and manage documents" },
    { value: "admin", label: "Admin", hint: "Full access, including team management" },
];

const selectClass =
    "h-9 rounded-md border border-input bg-background px-2.5 text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50";

function errorMessage(err: unknown, fallback: string): string {
    return err instanceof Error && err.message ? err.message : fallback;
}

export default function TeamPage() {
    const [me, setMe] = useState<User | null>(null);
    const [members, setMembers] = useState<User[]>([]);
    const [invitations, setInvitations] = useState<Invitation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [pageError, setPageError] = useState<string | null>(null);

    // Invite form
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<MemberRole>("viewer");
    const [isInviting, setIsInviting] = useState(false);
    const [inviteError, setInviteError] = useState<string | null>(null);
    const [created, setCreated] = useState<InvitationCreated | null>(null);

    const [busyId, setBusyId] = useState<string | null>(null);
    const { copy, isCopied } = useClipboard();

    useEffect(() => {
        let cancelled = false;
        getCurrentUser()
            .then(async (current) => {
                if (cancelled) return;
                setMe(current);
                if (current.role !== "admin") return;
                const [m, i] = await Promise.all([listMembers(), listInvitations()]);
                if (cancelled) return;
                setMembers(m);
                setInvitations(i);
            })
            .catch((err: unknown) => {
                if (!cancelled) setPageError(errorMessage(err, "Failed to load team."));
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const handleInvite = async (e: React.FormEvent) => {
        e.preventDefault();
        setInviteError(null);
        setCreated(null);
        if (!email.trim()) return;

        setIsInviting(true);
        try {
            const inv = await createInvitation(email.trim(), role);
            setCreated(inv);
            setEmail("");
            setRole("viewer");
            // A re-invite revokes the previous pending link for that email.
            setInvitations(await listInvitations());
        } catch (err) {
            setInviteError(errorMessage(err, "Could not create invitation."));
        } finally {
            setIsInviting(false);
        }
    };

    const handleRevoke = async (inv: Invitation) => {
        setBusyId(inv.id);
        setPageError(null);
        try {
            await revokeInvitation(inv.id);
            setInvitations((prev) => prev.map((i) => (i.id === inv.id ? { ...i, status: "revoked" } : i)));
            if (created?.id === inv.id) setCreated(null);
        } catch (err) {
            setPageError(errorMessage(err, "Could not revoke invitation."));
        } finally {
            setBusyId(null);
        }
    };

    const handleMemberChange = async (member: User, change: { role?: MemberRole; is_active?: boolean }) => {
        if (change.is_active === false && !window.confirm(`Deactivate ${member.full_name}? They will be signed out immediately.`)) {
            return;
        }
        setBusyId(member.id);
        setPageError(null);
        try {
            const updated = await updateMember(member.id, change);
            setMembers((prev) => prev.map((m) => (m.id === member.id ? { ...m, ...updated } : m)));
        } catch (err) {
            setPageError(errorMessage(err, "Could not update member."));
        } finally {
            setBusyId(null);
        }
    };

    if (isLoading) {
        return (
            <div className="flex flex-1 items-center justify-center p-10">
                <Spinner className="size-6" />
            </div>
        );
    }

    if (me && me.role !== "admin") {
        return (
            <div className="w-full max-w-xl mx-auto px-3 py-10 text-center space-y-2">
                <ShieldAlert className="size-8 mx-auto text-muted-foreground" />
                <h2 className="text-base font-semibold">Admins only</h2>
                <p className="text-sm text-muted-foreground">
                    Ask an admin of {me.tenant_name ?? "your organization"} to invite new members.
                </p>
            </div>
        );
    }

    const pending = invitations.filter((i) => i.status === "pending");
    const history = invitations.filter((i) => i.status !== "pending").slice(0, 10);
    const createdLink = created ? buildInviteLink(created.token) : "";

    return (
        <div className="w-full max-w-5xl mx-auto px-3 py-4 sm:px-6 sm:py-6 space-y-5 sm:space-y-6">
            <div>
                <h1 className="text-lg sm:text-xl font-semibold tracking-tight">Team</h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                    Invite people to {me?.tenant_name ?? "your organization"} and manage their access.
                </p>
            </div>

            {pageError && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2.5">
                    <AlertCircle className="size-4 shrink-0 mt-0.5" />
                    <span>{pageError}</span>
                </div>
            )}

            {/* ─── Invite ─────────────────────────────────── */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <UserPlus className="size-4 text-primary" /> Invite a member
                    </CardTitle>
                    <CardDescription className="text-xs">
                        They'll get a one-time link to create their account in this organization. Links expire after 7 days.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-3 sm:items-end">
                        <div className="flex-1 space-y-1.5">
                            <Label htmlFor="invite-email" className="text-xs font-medium">Email</Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                                <Input
                                    id="invite-email"
                                    type="email"
                                    required
                                    placeholder="colleague@company.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    disabled={isInviting}
                                    className="pl-9 h-11 sm:h-9 text-base sm:text-sm"
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="invite-role" className="text-xs font-medium">Role</Label>
                            <select
                                id="invite-role"
                                value={role}
                                onChange={(e) => setRole(e.target.value as MemberRole)}
                                disabled={isInviting}
                                className={`${selectClass} w-full sm:w-36`}
                                title={ROLES.find((r) => r.value === role)?.hint}
                            >
                                {ROLES.map((r) => (
                                    <option key={r.value} value={r.value}>{r.label}</option>
                                ))}
                            </select>
                        </div>
                        <Button type="submit" disabled={isInviting} className="h-9 gap-2 text-xs sm:text-sm">
                            {isInviting ? <Spinner className="size-4" /> : <UserPlus className="size-4" />}
                            Create invite
                        </Button>
                    </form>

                    {inviteError && (
                        <p className="text-xs text-destructive flex items-center gap-1.5">
                            <AlertCircle className="size-3.5" /> {inviteError}
                        </p>
                    )}

                    {created && (
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                                <p className="text-xs">
                                    Invite link for <span className="font-semibold">{created.email}</span> ({created.role}).{" "}
                                    <span className="text-muted-foreground">Copy it now: it won't be shown again.</span>
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setCreated(null)}
                                    className="text-muted-foreground hover:text-foreground"
                                    aria-label="Dismiss"
                                >
                                    <X className="size-3.5" />
                                </button>
                            </div>
                            <div className="flex gap-2">
                                <Input readOnly value={createdLink} className="h-9 font-mono text-[11px]" onFocus={(e) => e.target.select()} />
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-9 gap-1.5 text-xs shrink-0"
                                    onClick={() => copy(createdLink, "invite-link")}
                                >
                                    {isCopied("invite-link") ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                                    {isCopied("invite-link") ? "Copied" : "Copy"}
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* ─── Pending invitations ────────────────────── */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Link2 className="size-4 text-purple-500" /> Pending invitations
                        <Badge variant="outline" className="font-mono">{pending.length}</Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {pending.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No pending invitations.</p>
                    ) : (
                        <ul className="divide-y divide-border/60">
                            {pending.map((inv) => (
                                <li key={inv.id} className="py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                                    <span className="text-sm font-medium truncate flex-1 basis-full min-w-0 sm:basis-40">{inv.email}</span>
                                    <Badge variant="secondary" className="capitalize">{inv.role}</Badge>
                                    <span className="text-[11px] text-muted-foreground">
                                        Expires {formatDate(inv.expires_at)}
                                        {inv.invited_by_name ? ` · by ${inv.invited_by_name}` : ""}
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        disabled={busyId === inv.id}
                                        onClick={() => handleRevoke(inv)}
                                        className="h-11 sm:h-7 text-xs text-destructive hover:text-destructive"
                                    >
                                        Revoke
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {history.length > 0 && (
                        <details className="mt-3">
                            <summary className="text-[11px] text-muted-foreground cursor-pointer">Recent history</summary>
                            <ul className="mt-2 space-y-1">
                                {history.map((inv) => (
                                    <li key={inv.id} className="text-xs flex items-center gap-2 text-muted-foreground">
                                        <span className="truncate">{inv.email}</span>
                                        <Badge
                                            variant={inv.status === "accepted" ? "success" : inv.status === "expired" ? "warning" : "outline"}
                                            className="capitalize"
                                        >
                                            {inv.status}
                                        </Badge>
                                    </li>
                                ))}
                            </ul>
                        </details>
                    )}
                </CardContent>
            </Card>

            {/* ─── Members ────────────────────────────────── */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                        <Users className="size-4 text-primary" /> Members
                        <Badge variant="outline" className="font-mono">{members.length}</Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <ul className="divide-y divide-border/60">
                        {members.map((m) => {
                            const isMe = m.id === me?.id;
                            const busy = busyId === m.id;
                            return (
                                <li key={m.id} className="py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                    <div className="flex-1 basis-full min-w-0 sm:basis-48">
                                        <div className="text-sm font-medium flex flex-wrap items-center gap-2">
                                            <span className="wrap-anywhere">{m.full_name}</span>
                                            {isMe && <Badge variant="info">You</Badge>}
                                            {m.is_active === false && <Badge variant="destructive">Deactivated</Badge>}
                                        </div>
                                        <div className="text-[11px] text-muted-foreground truncate">{m.email}</div>
                                    </div>
                                    <select
                                        aria-label={`Role for ${m.full_name}`}
                                        value={m.role}
                                        disabled={isMe || busy}
                                        onChange={(e) => handleMemberChange(m, { role: e.target.value as MemberRole })}
                                        className={`${selectClass} max-sm:h-11 w-28`}
                                    >
                                        {ROLES.map((r) => (
                                            <option key={r.value} value={r.value}>{r.label}</option>
                                        ))}
                                    </select>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={isMe || busy}
                                        onClick={() => handleMemberChange(m, { is_active: m.is_active === false })}
                                        className="h-11 sm:h-8 w-24 text-xs"
                                    >
                                        {busy ? <Spinner className="size-3.5" /> : m.is_active === false ? "Reactivate" : "Deactivate"}
                                    </Button>
                                </li>
                            );
                        })}
                    </ul>
                </CardContent>
            </Card>
        </div>
    );
}
