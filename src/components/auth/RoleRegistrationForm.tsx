"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, MapPin, ShieldCheck, Gamepad2, Building2, AlertCircle } from "lucide-react";
import { useEthora, RoleType } from "@/context/EthoraContext";
import {
  ETHIOPIA_GEOGRAPHY,
  ETHIOPIAN_UNIVERSITIES,
  getWoredasByZone,
  getZonesByRegion,
} from "@/data/geography";
import { SUPPORTED_GAMES } from "@/data/games";
import { PRESET_AVATARS } from "@/lib/imageUpload";

interface RoleRegistrationFormProps {
  onSuccess?: () => void;
}

export function RoleRegistrationForm({ onSuccess }: RoleRegistrationFormProps) {
  const router = useRouter();
  const { registerAccount } = useEthora();

  const [role, setRole] = useState<RoleType>("gamer");
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [avatar, setAvatar] = useState<string>(PRESET_AVATARS[0].path);

  // Ethiopian Location state (real selection, cascading)
  const [regionId, setRegionId] = useState(ETHIOPIA_GEOGRAPHY[0].id);
  const zones = getZonesByRegion(regionId);
  const [zoneId, setZoneId] = useState(zones[0]?.id || "");
  const woredas = getWoredasByZone(regionId, zoneId);
  const [woredaId, setWoredaId] = useState(woredas[0]?.id || "");
  const [communityName, setCommunityName] = useState(
    woredas[0]?.communities[0] || ""
  );
  const [universityId, setUniversityId] = useState("");

  // Gamer onboarding
  const [primaryGameId, setPrimaryGameId] = useState(SUPPORTED_GAMES[0].id);
  const [inGameName, setInGameName] = useState("");
  const [platform, setPlatform] = useState<"PC" | "Mobile" | "Console">("PC");
  const [gamerProof, setGamerProof] = useState("");

  // Organizer / Organization onboarding
  const [orgName, setOrgName] = useState("");
  const [orgTag, setOrgTag] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [orgBio, setOrgBio] = useState("");
  const [orgProof, setOrgProof] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRegionChange = (nextRegId: string) => {
    setRegionId(nextRegId);
    const nextZones = getZonesByRegion(nextRegId);
    const firstZone = nextZones[0];
    setZoneId(firstZone?.id || "");
    const nextWoredas = firstZone ? getWoredasByZone(nextRegId, firstZone.id) : [];
    const firstWoreda = nextWoredas[0];
    setWoredaId(firstWoreda?.id || "");
    setCommunityName(firstWoreda?.communities[0] || "");
  };

  const handleZoneChange = (nextZoneId: string) => {
    setZoneId(nextZoneId);
    const nextWoredas = getWoredasByZone(regionId, nextZoneId);
    const firstWoreda = nextWoredas[0];
    setWoredaId(firstWoreda?.id || "");
    setCommunityName(firstWoreda?.communities[0] || "");
  };

  const handleWoredaChange = (nextWoredaId: string) => {
    setWoredaId(nextWoredaId);
    const selected = woredas.find((w) => w.id === nextWoredaId);
    if (selected?.communities[0]) {
      setCommunityName(selected.communities[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    const regionObj = ETHIOPIA_GEOGRAPHY.find((r) => r.id === regionId);
    const zoneObj = zones.find((z) => z.id === zoneId);
    const woredaObj = woredas.find((w) => w.id === woredaId);
    const uniObj = ETHIOPIAN_UNIVERSITIES.find((u) => u.id === universityId);
    const gameObj = SUPPORTED_GAMES.find((g) => g.id === primaryGameId);

    const res = await registerAccount({
      role,
      name: name.trim(),
      tag: role === "gamer" ? tag.trim() : orgTag.trim().toUpperCase(),
      email: email.trim(),
      password,
      avatar,
      regionId: regionObj?.id || regionId,
      regionName: regionObj?.name || "Addis Ababa",
      zoneId: zoneObj?.id || zoneId,
      zoneName: zoneObj?.name || "",
      woredaId: woredaObj?.id || woredaId,
      woredaName: woredaObj?.name || "",
      communityName: communityName.trim(),
      universityId: uniObj?.id,
      universityName: uniObj?.name,
      primaryGameId: gameObj?.id,
      primaryGameName: gameObj?.name,
      inGameName: inGameName.trim(),
      platform,
      orgName: orgName.trim(),
      orgTag: orgTag.trim().toUpperCase(),
      venueAddress: venueAddress.trim(),
      contactPhone: contactPhone.trim(),
      bio: orgBio.trim(),
      verificationProof: role === "gamer" ? gamerProof.trim() : orgProof.trim(),
    });

    setLoading(false);

    if (!res.success || !res.session) {
      setErrorMsg(res.error || "Could not complete registration.");
      return;
    }

    if (onSuccess) onSuccess();
    if (res.session.role === "organizer" || res.session.role === "organization") {
      router.push("/organizer");
    } else if (res.session.role === "admin") {
      router.push("/admin");
    } else {
      router.push("/dashboard");
    }
  };

  const isOrgRole = role === "organizer" || role === "organization";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {errorMsg && (
        <div className="p-2.5 rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-200 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Role Selector */}
      <div>
        <label className="block text-[12px] font-[600] text-[#B8B3CC] mb-1">
          Account Type
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: "gamer", label: "Gamer" },
              { id: "organizer", label: "Organizer" },
              { id: "organization", label: "Organization" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setRole(item.id);
                setErrorMsg(null);
              }}
              className={`py-2 px-2 rounded-xl text-[12px] font-[600] border transition ${
                role === item.id
                  ? "bg-[#A855F7] border-[#A855F7] text-[#F4F1FF] shadow-[0_0_12px_rgba(168,85,247,0.35)]"
                  : "bg-[#0A0A12] border-[rgba(168,85,247,0.25)] text-[#7D7896] hover:text-[#B8B3CC]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Identity Section */}
      {!isOrgRole ? (
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-[600] text-[#B8B3CC] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dawit Alemu"
              className="w-full px-3 py-2 rounded-xl border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] text-sm text-[#F4F1FF] placeholder-[#7D7896] focus:outline-none focus:border-[#A855F7]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-[600] text-[#B8B3CC] mb-1">
              Gamer Tag
            </label>
            <input
              type="text"
              required
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="ShadowStrike"
              className="w-full px-3 py-2 rounded-xl border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] text-sm text-[#F4F1FF] placeholder-[#7D7896] focus:outline-none focus:border-[#A855F7]"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2.5 p-2.5 rounded-xl border border-cyan-500/25 bg-[#0A0D16]">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-cyan-300">
            <Building2 className="w-3.5 h-3.5" />
            <span>
              {role === "organization" ? "Esports Organization" : "Tournament Organizer"} Details
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-[11px] font-[600] text-[#B8B3CC] mb-1">
                Organization / Cyber Hub Name
              </label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Hawassa Cyber Arena"
                className="w-full px-3 py-2 rounded-xl border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] text-sm text-[#F4F1FF] placeholder-[#7D7896] focus:outline-none focus:border-[#A855F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-[600] text-[#B8B3CC] mb-1">
                Short Tag
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={orgTag}
                onChange={(e) => setOrgTag(e.target.value.toUpperCase())}
                placeholder="HCA"
                className="w-full px-2.5 py-2 rounded-xl border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] text-sm font-mono uppercase text-[#F4F1FF] placeholder-[#7D7896] focus:outline-none focus:border-[#A855F7]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-[600] text-[#B8B3CC] mb-1">
                Director / Contact Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Robel Tesfaye"
                className="w-full px-3 py-2 rounded-xl border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] text-sm text-[#F4F1FF] placeholder-[#7D7896] focus:outline-none focus:border-[#A855F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-[600] text-[#B8B3CC] mb-1">
                Phone / Telegram
              </label>
              <input
                type="text"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+2519... or @handle"
                className="w-full px-3 py-2 rounded-xl border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] text-sm text-[#F4F1FF] placeholder-[#7D7896] focus:outline-none focus:border-[#A855F7]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Email & Password */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-[600] text-[#B8B3CC] mb-1">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isOrgRole ? "ops@yourhub.et" : "player@ethora.et"}
            className="w-full px-3 py-2 rounded-xl border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] text-sm text-[#F4F1FF] placeholder-[#7D7896] focus:outline-none focus:border-[#A855F7]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-[600] text-[#B8B3CC] mb-1">
            Password (min 6 chars)
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create password"
              className="w-full pl-3 pr-9 py-2 rounded-xl border border-[rgba(168,85,247,0.25)] bg-[#0A0A12] text-sm text-[#F4F1FF] placeholder-[#7D7896] focus:outline-none focus:border-[#A855F7]"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-[#7D7896] hover:text-[#F4F1FF]"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Ethiopian Geography (Real Location Required) */}
      <div className="p-2.5 rounded-xl border border-[rgba(168,85,247,0.2)] bg-[#0A0A12]/70 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-violet-300">
          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
          <span>{isOrgRole ? "Operating Region & Venue" : "Your Ethiopian Region & Cyber Hub"}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-[#9E99B8] mb-0.5">
              Region / City Admin
            </label>
            <select
              value={regionId}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white"
            >
              {ETHIOPIA_GEOGRAPHY.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {!isOrgRole ? (
            <div>
              <label className="block text-[10px] font-semibold text-[#9E99B8] mb-0.5">
                Zone / Sub-City
              </label>
              <select
                value={zoneId}
                onChange={(e) => handleZoneChange(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-[10px] font-semibold text-[#9E99B8] mb-0.5">
                Physical Venue / Arena Address
              </label>
              <input
                type="text"
                required
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                placeholder="e.g. Piassa, Hawassa"
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white placeholder-[#7D7896]"
              />
            </div>
          )}
        </div>

        {!isOrgRole && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-[#9E99B8] mb-0.5">
                Woreda / District
              </label>
              <select
                value={woredaId}
                onChange={(e) => handleWoredaChange(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white"
              >
                {woredas.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#9E99B8] mb-0.5">
                Cyber Hub / Home Lounge
              </label>
              <input
                type="text"
                required
                value={communityName}
                onChange={(e) => setCommunityName(e.target.value)}
                placeholder="Your gaming hub"
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white placeholder-[#7D7896]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Role-Specific Game or Organization Verification Proof */}
      {!isOrgRole ? (
        <div className="p-2.5 rounded-xl border border-[rgba(168,85,247,0.2)] bg-[#0A0A12]/70 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-violet-300">
            <Gamepad2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Primary Game &amp; Verification Request</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={primaryGameId}
              onChange={(e) => setPrimaryGameId(e.target.value)}
              className="px-2 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white"
            >
              {SUPPORTED_GAMES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.shortName}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={inGameName}
              onChange={(e) => setInGameName(e.target.value)}
              placeholder="In-Game ID (e.g. Tag#ET)"
              className="px-2.5 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white placeholder-[#7D7896]"
            />
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as "PC" | "Mobile" | "Console")}
              className="px-2 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white"
            >
              <option value="PC">PC</option>
              <option value="Mobile">Mobile</option>
              <option value="Console">Console</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={universityId}
              onChange={(e) => setUniversityId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white"
            >
              <option value="">Independent Player (No Campus)</option>
              {ETHIOPIAN_UNIVERSITIES.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.shortName} — {u.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={gamerProof}
              onChange={(e) => setGamerProof(e.target.value)}
              placeholder="Optional: Rank / ID Proof Link (for Admin)"
              className="px-2.5 py-1.5 rounded-lg border border-[#232A42] bg-[#14111F] text-xs text-white placeholder-[#7D7896]"
            />
          </div>
        </div>
      ) : (
        <div className="p-2.5 rounded-xl border border-amber-500/30 bg-amber-950/15 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-amber-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verification Proof (Required for Admin Approval)</span>
          </div>
          <input
            type="text"
            required
            value={orgProof}
            onChange={(e) => setOrgProof(e.target.value)}
            placeholder="Trade license ref, cyber cafe photo URL, or official Telegram/page link"
            className="w-full px-3 py-2 rounded-lg border border-amber-500/30 bg-[#0A0A12] text-xs text-white placeholder-[#7D7896]"
          />
          <input
            type="text"
            value={orgBio}
            onChange={(e) => setOrgBio(e.target.value)}
            placeholder="Short description of events/games your organization hosts (optional)"
            className="w-full px-3 py-1.5 rounded-lg border border-[#232A42] bg-[#0A0A12] text-xs text-white placeholder-[#7D7896]"
          />
          <p className="text-[10px] text-amber-200/80 leading-snug">
            New organizers/organizations start pending review. ETHORA Admin approves your proof before tournament publishing unlocks.
          </p>
        </div>
      )}

      {/* Avatar Picker */}
      <div>
        <label className="block text-[11px] font-[600] text-[#B8B3CC] mb-1">
          {isOrgRole ? "Club / Organizer Emblem" : "Choose Your Esports Avatar"}
        </label>
        <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
          {PRESET_AVATARS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setAvatar(preset.path)}
              title={preset.name}
              className={`p-0.5 rounded-xl border transition overflow-hidden ${
                avatar === preset.path
                  ? "border-[#A855F7] bg-[#A855F7]/20 shadow-[0_0_10px_rgba(168,85,247,0.5)] scale-105"
                  : "border-[rgba(168,85,247,0.2)] bg-[#0A0A12] hover:border-[#A855F7]/60"
              }`}
            >
              <img
                src={preset.path}
                alt={preset.name}
                className="w-full aspect-square rounded-lg object-cover"
              />
            </button>
          ))}
        </div>
      </div>

      <div className="pt-1">
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-[#F4F1FF] font-[700] text-sm uppercase tracking-wider shadow-[0_0_20px_rgba(168,85,247,0.45)] transition cursor-pointer disabled:opacity-60"
        >
          {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT →"}
        </button>
      </div>
    </form>
  );
}
