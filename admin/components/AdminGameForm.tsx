"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import FacetBackground from "@mazaa/shared/components/FacetBackground";
import Image from "next/image";
import { api, ApiError } from "@mazaa/shared/lib/api";
import { isHostedGame, isUploadedMedia } from "@mazaa/shared/lib/gameUrls";
import ThemedSelect from "@mazaa/shared/components/ThemedSelect";
import { CheckList, CheckSummaryBadge } from "@mazaa/shared/components/dev/ui";
import { AdminGameUpload, Game } from "@mazaa/shared/types";
import { CATEGORY_METAS } from "@mazaa/shared/data/categoryContent";
import { GENDER_OPTIONS, AGE_GROUP_OPTIONS, MOBILE_PLATFORM_OPTIONS } from "@mazaa/shared/data/gameMeta";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (game: Game) => void;
  editing: Game | null;
}

const CATEGORIES = CATEGORY_METAS.map((c) => c.category);

const emptyForm = {
  title: "",
  slug: "",
  description: "",
  thumbnail: "",
  embedUrl: "",
  embedWidth: "",
  embedHeight: "",
  previewVideo: "",
  instructions: "",
  category: CATEGORIES[0] ?? "",
  tags: "",
  featured: false,
  rating: 0,
  plays: 0,
  publisher: "Mazaa Games",
  mobileCompatibility: [...MOBILE_PLATFORM_OPTIONS] as string[],
  genders: [...GENDER_OPTIONS] as string[],
  ageGroups: [...AGE_GROUP_OPTIONS] as string[],
};

const slugify = (s: string) =>
  s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const inputStyle = {
  background: "var(--p-field)",
  border: "1px solid var(--p-input-border)",
  color: "var(--p-input-text)",
} as const;

export default function AdminGameForm({ isOpen, onClose, onSaved, editing }: Props) {
  const [form, setForm] = useState(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [thumbnailMode, setThumbnailMode] = useState<"upload" | "url">("upload");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [gameMode, setGameMode] = useState<"upload" | "url">("upload");
  const [zipProgress, setZipProgress] = useState<number | null>(null); // null = idle, 100 = extracting
  const [zipName, setZipName] = useState("");
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [videoMode, setVideoMode] = useState<"upload" | "url">("upload");
  const [videoProgress, setVideoProgress] = useState<number | null>(null); // null = idle
  const zipBusy = zipProgress !== null;
  // Automated build check result for the last ZIP; failedZip keeps a rejected file for "Upload anyway"
  const [zipReport, setZipReport] = useState<Omit<AdminGameUpload, "url"> | null>(null);
  const [failedZip, setFailedZip] = useState<File | null>(null);
  const [showChecks, setShowChecks] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (editing) {
      setForm({
        title: editing.title,
        slug: editing.slug,
        description: editing.description,
        thumbnail: editing.thumbnail,
        embedUrl: editing.embedUrl,
        embedWidth: editing.embedWidth ? String(editing.embedWidth) : "",
        embedHeight: editing.embedHeight ? String(editing.embedHeight) : "",
        previewVideo: editing.previewVideo ?? "",
        instructions: editing.instructions ?? "",
        category: editing.category,
        tags: editing.tags.join(", "),
        featured: editing.featured,
        rating: editing.rating,
        plays: editing.plays,
        publisher: editing.publisher || "Mazaa Games",
        mobileCompatibility: editing.mobileCompatibility ?? [...MOBILE_PLATFORM_OPTIONS],
        genders: editing.genders ?? [...GENDER_OPTIONS],
        ageGroups: editing.ageGroups ?? [...AGE_GROUP_OPTIONS],
      });
      setSlugTouched(true);
      setThumbnailMode(isUploadedMedia(editing.thumbnail) ? "upload" : "url");
      setGameMode(isHostedGame(editing.embedUrl) ? "upload" : "url");
      setVideoMode(!editing.previewVideo || isUploadedMedia(editing.previewVideo) ? "upload" : "url");
    } else {
      setForm(emptyForm);
      setSlugTouched(false);
      setThumbnailMode("upload");
      setGameMode("upload");
      setVideoMode("upload");
    }
    setZipName("");
    setZipProgress(null);
    setZipReport(null);
    setFailedZip(null);
    setShowChecks(false);
  }, [isOpen, editing]);

  if (!mounted || !isOpen) return null;

  const set = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const toggleListValue = (key: "mobileCompatibility" | "genders" | "ageGroups", value: string) => {
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));
  };

  const handleTitleChange = (val: string) => {
    set("title", val);
    if (!slugTouched) set("slug", slugify(val));
  };

  const handleFileSelect = async (file: File) => {
    setError("");
    setUploading(true);
    try {
      const { url } = await api.uploadImage(file);
      set("thumbnail", url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleVideoSelect = async (file: File) => {
    setError("");
    if (!file.type.startsWith("video/")) {
      setError("Please choose a video file (MP4, WEBM, OGG or MOV)");
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setError("Video is too large (max 100 MB)");
      return;
    }
    setVideoProgress(0);
    try {
      const { url } = await api.uploadVideo(file, setVideoProgress);
      set("previewVideo", url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Video upload failed");
    } finally {
      setVideoProgress(null);
    }
  };

  const handleZipSelect = async (file: File, force = false) => {
    setError("");
    if (!file.name.toLowerCase().endsWith(".zip")) {
      setError("Please choose a .zip file");
      return;
    }
    setZipName(file.name);
    setZipProgress(0);
    setZipReport(null);
    setFailedZip(null);
    try {
      const { url, checks, checkStatus } = await api.uploadGameZip(file, setZipProgress, force);
      set("embedUrl", url);
      setZipReport({ checks, checkStatus });
      setShowChecks(checkStatus !== "pass");
    } catch (err) {
      setZipName("");
      const data = err instanceof ApiError ? (err.data as Partial<AdminGameUpload>) : null;
      if (err instanceof ApiError && err.status === 422 && data?.checks) {
        // Failed build checks: show why, and let the admin decide whether to publish it anyway
        setZipReport({ checks: data.checks, checkStatus: "fail" });
        setFailedZip(file);
        setShowChecks(true);
      } else {
        setError(err instanceof Error ? err.message : "Game upload failed");
      }
    } finally {
      setZipProgress(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim() || !form.slug.trim() || !form.embedUrl.trim() || !form.category) {
      setError(
        gameMode === "upload" && !form.embedUrl.trim()
          ? "Upload the game ZIP first"
          : "Title, slug, embed URL and category are required"
      );
      return;
    }

    const payload: Partial<Game> = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      thumbnail: form.thumbnail.trim(),
      embedUrl: form.embedUrl.trim(),
      embedWidth: Number(form.embedWidth) || undefined,
      embedHeight: Number(form.embedHeight) || undefined,
      previewVideo: form.previewVideo.trim() || undefined,
      instructions: form.instructions.trim() || undefined,
      category: form.category,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      featured: form.featured,
      rating: Number(form.rating) || 0,
      plays: Number(form.plays) || 0,
      publisher: form.publisher.trim() || "Mazaa Games",
      mobileCompatibility: form.mobileCompatibility,
      genders: form.genders,
      ageGroups: form.ageGroups,
    };

    setSaving(true);
    try {
      const saved = editing
        ? await api.updateGame((editing._id ?? editing.id)!, payload)
        : await api.createGame(payload);
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto"
      style={{ background: "rgba(11,0,33,0.45)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="panel-card w-full max-w-lg rounded-3xl relative isolate overflow-hidden flex flex-col"
        style={{
          background: "#160042",
          border: "1px solid rgba(255,255,255,0.25)",
          boxShadow: "0 24px 70px rgba(10,0,35,0.6), inset 0 1px 0 rgba(255,255,255,0.3)",
          maxHeight: "min(600px, 85vh)",
        }}
      >
        <div className="absolute inset-0 -z-10" aria-hidden><FacetBackground night /></div>
        <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
          <h2 className="text-lg font-extrabold" style={{ color: "var(--p-text)" }}>
            {editing ? "Edit Game" : "Add Game"}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg transition-opacity hover:opacity-60 cursor-pointer"
            style={{ color: "var(--p-faint)" }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-3 overflow-y-auto px-6 pb-6 modal-scroll"
        >
          <input
            placeholder="Title"
            value={form.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            required
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={inputStyle}
          />
          <input
            placeholder="Slug (URL-friendly identifier)"
            value={form.slug}
            onChange={(e) => { setSlugTouched(true); set("slug", e.target.value); }}
            required
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={inputStyle}
          />
          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={3}
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none"
            style={inputStyle}
          />
          <div>
            <p className="text-xs font-bold mb-1.5" style={{ color: "var(--p-text-3)" }}>Game</p>
            <div className="flex items-center gap-4 mb-2">
              <label className="flex items-center gap-1.5 text-sm font-semibold cursor-pointer" style={{ color: "var(--p-text)" }}>
                <input
                  type="radio"
                  name="gameMode"
                  checked={gameMode === "upload"}
                  onChange={() => setGameMode("upload")}
                  disabled={zipBusy}
                  className="w-4 h-4 accent-orange-500"
                />
                Upload ZIP
              </label>
              <label className="flex items-center gap-1.5 text-sm font-semibold cursor-pointer" style={{ color: "var(--p-text)" }}>
                <input
                  type="radio"
                  name="gameMode"
                  checked={gameMode === "url"}
                  onChange={() => setGameMode("url")}
                  disabled={zipBusy}
                  className="w-4 h-4 accent-orange-500"
                />
                Embed URL
              </label>
            </div>

            {gameMode === "url" ? (
              <input
                placeholder="Embed URL (iframe src)"
                value={form.embedUrl}
                onChange={(e) => set("embedUrl", e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                style={inputStyle}
              />
            ) : (
              <>
                <input
                  ref={zipInputRef}
                  type="file"
                  accept=".zip,application/zip,application/x-zip-compressed"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleZipSelect(file);
                    e.target.value = "";
                  }}
                />
                <div
                  onClick={() => !zipBusy && zipInputRef.current?.click()}
                  className="w-full rounded-xl px-4 py-4 flex flex-col items-center justify-center gap-1.5 text-center"
                  style={{ ...inputStyle, borderStyle: "dashed", cursor: zipBusy ? "wait" : "pointer" }}
                >
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: "var(--p-text-3)" }}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v12m0-12l-4 4m4-4l4 4" />
                  </svg>
                  <span className="text-sm font-semibold" style={{ color: "var(--p-text-2)" }}>
                    {zipBusy
                      ? zipProgress! < 100 ? `Uploading ${zipName}… ${zipProgress}%` : "Extracting game files…"
                      : form.embedUrl && isHostedGame(form.embedUrl)
                        ? `${zipName || "Game uploaded"} ✓ — click to replace`
                        : "Click to upload game ZIP (must contain index.html, max 200 MB)"}
                  </span>
                  {zipBusy && (
                    <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "var(--p-subtle-2)" }}>
                      <div
                        className="h-full transition-all"
                        style={{ width: `${zipProgress}%`, background: "linear-gradient(135deg,#ff9800,#ff2975)" }}
                      />
                    </div>
                  )}
                </div>
                {form.embedUrl && !zipBusy && !failedZip && (
                  <p className="text-xs mt-1 break-all" style={{ color: "var(--p-faint)" }}>{form.embedUrl}</p>
                )}
                {zipReport && !zipBusy && (
                  <div className="mt-2 rounded-xl p-3 space-y-2" style={{ background: "var(--p-subtle)" }}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold flex items-center gap-2" style={{ color: "var(--p-text-2)" }}>
                        Automated build check
                        <CheckSummaryBadge status={zipReport.checkStatus} label={zipReport.checkStatus.toUpperCase()} />
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowChecks((v) => !v)}
                        className="text-xs font-bold cursor-pointer"
                        style={{ color: "#ff9800" }}
                      >
                        {showChecks ? "Hide details" : "Show details"}
                      </button>
                    </div>
                    {failedZip && (
                      <p className="text-xs font-semibold" style={{ color: "var(--p-red)" }}>
                        This build failed the checks and was not saved. Players will probably see a broken game.
                        Fix the ZIP and upload it again, or publish it anyway.
                      </p>
                    )}
                    {showChecks && <CheckList items={zipReport.checks} />}
                    {failedZip && (
                      <button
                        type="button"
                        onClick={() => handleZipSelect(failedZip, true)}
                        className="text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                        style={{ background: "rgba(239,68,68,0.12)", color: "var(--p-red)", border: "1px solid rgba(239,68,68,0.35)" }}
                      >
                        Upload anyway (ignore failed checks)
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number" min={1}
              placeholder="Game width (px, e.g. 800)"
              value={form.embedWidth}
              onChange={(e) => set("embedWidth", e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
            <input
              type="number" min={1}
              placeholder="Game height (px, e.g. 600)"
              value={form.embedHeight}
              onChange={(e) => set("embedHeight", e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <p className="text-xs -mt-1.5" style={{ color: "var(--p-faint)" }}>
            Native resolution of the game (from its embed page). Used to size the player without letterboxing — leave blank to default to 16:9.
          </p>
          <div>
            <div className="flex items-center gap-4 mb-2">
              <label className="flex items-center gap-1.5 text-sm font-semibold cursor-pointer" style={{ color: "var(--p-text)" }}>
                <input
                  type="radio"
                  name="thumbnailMode"
                  checked={thumbnailMode === "upload"}
                  onChange={() => setThumbnailMode("upload")}
                  className="w-4 h-4 accent-orange-500"
                />
                Upload
              </label>
              <label className="flex items-center gap-1.5 text-sm font-semibold cursor-pointer" style={{ color: "var(--p-text)" }}>
                <input
                  type="radio"
                  name="thumbnailMode"
                  checked={thumbnailMode === "url"}
                  onChange={() => setThumbnailMode("url")}
                  className="w-4 h-4 accent-orange-500"
                />
                URL
              </label>
            </div>

            {thumbnailMode === "url" ? (
              <input
                placeholder="Thumbnail image URL"
                value={form.thumbnail}
                onChange={(e) => set("thumbnail", e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                style={inputStyle}
              />
            ) : (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelect(file);
                    e.target.value = "";
                  }}
                />
                <div
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  className="w-full rounded-xl overflow-hidden relative group"
                  style={{ ...inputStyle, aspectRatio: "16/9", cursor: uploading ? "wait" : "pointer" }}
                >
                  {form.thumbnail ? (
                    <>
                      <Image src={form.thumbnail} alt="Thumbnail preview" fill unoptimized className="object-cover" />
                      <div
                        className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ background: "rgba(0,0,0,0.55)" }}
                      >
                        <span className="text-sm font-bold text-white">
                          {uploading ? "Uploading..." : "Click to change image"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); set("thumbnail", ""); }}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                        style={{ background: "rgba(0,0,0,0.6)" }}
                      >
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5" style={{ color: "var(--p-text-3)" }}>
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M14 8h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-sm font-semibold">
                        {uploading ? "Uploading..." : "Click to upload thumbnail"}
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          <div>
            <div className="flex items-center gap-4 mb-2">
              <span className="text-sm font-semibold" style={{ color: "var(--p-text-3)" }}>
                Preview video <span className="font-normal">(optional, plays on hover)</span>
              </span>
              <label className="flex items-center gap-1.5 text-sm font-semibold cursor-pointer" style={{ color: "var(--p-text)" }}>
                <input
                  type="radio"
                  name="videoMode"
                  checked={videoMode === "upload"}
                  onChange={() => setVideoMode("upload")}
                  className="w-4 h-4 accent-orange-500"
                />
                Upload
              </label>
              <label className="flex items-center gap-1.5 text-sm font-semibold cursor-pointer" style={{ color: "var(--p-text)" }}>
                <input
                  type="radio"
                  name="videoMode"
                  checked={videoMode === "url"}
                  onChange={() => setVideoMode("url")}
                  className="w-4 h-4 accent-orange-500"
                />
                URL
              </label>
            </div>

            {videoMode === "url" ? (
              <input
                placeholder="Preview video URL"
                value={form.previewVideo}
                onChange={(e) => set("previewVideo", e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
                style={inputStyle}
              />
            ) : (
              <>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/quicktime"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleVideoSelect(file);
                    e.target.value = "";
                  }}
                />
                <div
                  onClick={() => videoProgress === null && videoInputRef.current?.click()}
                  className="w-full rounded-xl overflow-hidden relative group"
                  style={{ ...inputStyle, aspectRatio: "16/9", cursor: videoProgress !== null ? "wait" : "pointer" }}
                >
                  {form.previewVideo && videoProgress === null ? (
                    <>
                      <video
                        key={form.previewVideo}
                        src={form.previewVideo}
                        muted
                        loop
                        autoPlay
                        playsInline
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div
                        className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ background: "rgba(0,0,0,0.55)" }}
                      >
                        <span className="text-sm font-bold text-white">Click to change video</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); set("previewVideo", ""); }}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                        style={{ background: "rgba(0,0,0,0.6)" }}
                      >
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5" style={{ color: "var(--p-text-3)" }}>
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span className="text-sm font-semibold">
                        {videoProgress !== null
                          ? `Uploading video… ${videoProgress}%`
                          : "Click to upload preview video (MP4, WEBM, MOV — max 100 MB)"}
                      </span>
                      {videoProgress !== null && (
                        <div className="w-2/3 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.15)" }}>
                          <div className="h-full bg-orange-500 transition-all" style={{ width: `${videoProgress}%` }} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          <textarea
            placeholder="Instructions (how to play)"
            value={form.instructions}
            onChange={(e) => set("instructions", e.target.value)}
            rows={3}
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none"
            style={inputStyle}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ThemedSelect value={form.category} onChange={(v) => set("category", v)} options={CATEGORIES} placeholder="Category" />
            <input
              placeholder="Tags (comma separated)"
              value={form.tags}
              onChange={(e) => set("tags", e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <input
              type="number" min={0} max={5} step={0.1}
              placeholder="Rating"
              value={form.rating}
              onChange={(e) => set("rating", Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
            <input
              type="number" min={0}
              placeholder="Plays"
              value={form.plays}
              onChange={(e) => set("plays", Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
            <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer" style={{ color: "var(--p-text)" }}>
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => set("featured", e.target.checked)}
                className="w-4 h-4"
              />
              Featured
            </label>
          </div>

          <input
            placeholder="Published by"
            value={form.publisher}
            onChange={(e) => set("publisher", e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={inputStyle}
          />

          <CheckboxGroup
            label="Mobile Web Compatible"
            options={MOBILE_PLATFORM_OPTIONS}
            selected={form.mobileCompatibility}
            onToggle={(v) => toggleListValue("mobileCompatibility", v)}
          />
          <CheckboxGroup
            label="Gender"
            options={GENDER_OPTIONS}
            selected={form.genders}
            onToggle={(v) => toggleListValue("genders", v)}
          />
          <CheckboxGroup
            label="Age Group"
            options={AGE_GROUP_OPTIONS}
            selected={form.ageGroups}
            onToggle={(v) => toggleListValue("ageGroups", v)}
          />

          {error && (
            <p className="text-sm text-center" style={{ color: "var(--p-red)" }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={saving || uploading || zipBusy || videoProgress !== null}
            className="w-full h-12 rounded-full font-extrabold text-sm transition hover:brightness-110 mt-2 cursor-pointer disabled:cursor-not-allowed"
            style={{
              background: "#ff9800",
              color: "#160042",
              opacity: saving || uploading || zipBusy ? 0.7 : 1,
            }}
          >
            {saving ? "Saving..." : editing ? "Save Changes" : "Add Game"}
          </button>
        </form>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

function CheckboxGroup({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: readonly string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div>
      <p className="text-xs font-bold mb-1.5" style={{ color: "var(--p-text-3)" }}>{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onToggle(opt)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
              style={
                active
                  ? { background: "rgba(255,152,0,0.18)", color: "#ff9800", border: "1px solid rgba(255,152,0,0.4)" }
                  : { background: "var(--p-subtle)", color: "var(--p-text-4)", border: "1px solid var(--p-input-border)" }
              }
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
