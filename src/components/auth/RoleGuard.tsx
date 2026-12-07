"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";
import { useEthora, type RoleType } from "@/context/EthoraContext";
import { getDefaultHomeForRole } from "@/lib/authRole";

interface RoleGuardProps {
  allowedRoles: RoleType[];
  children: React.ReactNode;
  areaName: string;
  requiredLabel: string;
}

export function RoleGuard({
  allowedRoles,
  children,
  areaName,
  requiredLabel,
}: RoleGuardProps) {
  const { currentSession, isInitialized, isAuthenticated } = useEthora();

  if (!isInitialized) {
    return (
      <div className="flex-1 flex items-center justify-center py-24 text-slate-400">
        <div className="w-7 h-7 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const isAllowed = isAuthenticated && allowedRoles.includes(currentSession.role);

  if (!isAllowed) {
    const homeHref = getDefaultHomeForRole(currentSession.role);
    return (
      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-20">
        <div className="rounded-2xl border border-rose-500/35 bg-[#120F1D] p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-rose-400">
              Restricted Access · Role Permission Required
            </span>
            <h1 className="text-2xl font-black text-white font-sans">
              {areaName} Is Restricted
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Your active account (<strong>{currentSession.tag}</strong>, role:{" "}
              <strong className="uppercase text-amber-300">{currentSession.role}</strong>) does not
              have permission for this area. Required role:{" "}
              <strong className="text-emerald-300">{requiredLabel}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href={homeHref}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition"
            >
              <span>Go to My Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/auth/signin"
              className="px-5 py-2.5 rounded-xl border border-[#232A42] bg-[#141826] hover:border-violet-500/40 text-slate-200 text-xs font-bold uppercase tracking-wider transition"
            >
              Switch Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
