"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import Avatar from "./Avatar";
import { useAuth } from "../contexts/AuthContext";
import { AVATARS } from "../data/avatars";
import { api } from "../lib/api";

/** The profile icon as a button that opens the picker */
export function AvatarButton({ open, onClick, className }: { open: boolean; onClick: () => void; className: string }) {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <button type="button" onClick={onClick} aria-expanded={open} aria-label="Change your profile icon" title="Change your profile icon"
      className="relative shrink-0 rounded-full cursor-pointer transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 outline-[#ff2975]">
      <Avatar id={user.avatar} name={user.username} className={className} />
      <span className="absolute -right-0.5 -bottom-0.5 w-6 h-6 rounded-full flex items-center justify-center bg-white text-[#160042] shadow">
        <Icon icon="lucide:pencil" width={13} aria-hidden />
      </span>
    </button>
  );
}

/** All profile icons, in the text colour of the card around it. The choice counts once it is saved. */
export default function AvatarPicker({ onSaved }: { onSaved: () => void }) {
  const { user, refreshUser } = useAuth();
  const current = user?.avatar ?? null;
  const [picked, setPicked] = useState<string | null>(current);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  if (!user) return null;

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await api.setAvatar(picked);
      await refreshUser();
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The icon could not be saved");
      setSaving(false);
    }
  };

  const option = (id: string | null, label: string) => (
    <button key={label} type="button" onClick={() => setPicked(id)} disabled={saving} aria-pressed={picked === id} aria-label={label}
      className={`flex w-14 h-14 rounded-full cursor-pointer transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-4 outline-current ring-offset-2 ${picked === id ? "ring-3 ring-[#ff2975]" : ""}`}>
      <Avatar id={id ?? undefined} name={user.username} className="w-14 h-14 text-2xl" />
    </button>
  );

  return (
    <div className="w-full text-center">
      <p className="text-lg font-extrabold">Choose your profile icon</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3.5">
        {AVATARS.map((id, i) => option(id, `Icon ${i + 1}`))}
        {option(null, "First letter of your name")}
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-bold text-[#ff5252]">{error}</p>}
      <button type="button" onClick={save} disabled={saving || picked === current}
        className="mt-6 h-12 px-8 rounded-full text-sm font-bold bg-[#ff9800] text-[#160042] cursor-pointer transition hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed">
        {saving ? "Saving…" : "Save icon"}
      </button>
    </div>
  );
}
