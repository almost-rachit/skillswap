import { useEffect, useMemo, useState, type FormEvent } from "react";
import { BookOpen, Clock, Heart, Plus, Search, User, X } from "lucide-react";
import { EmptyNotebookIcon, NavBlogsIcon } from "../components/cuteIcons";
import { ModalPortal } from "../components/modalPortal";
import { useSkillSwap } from "../context/skillSwapContext";
import {
    BLOGS_STORAGE_KEY,
    estimateReadMinutes,
    loadBlogs,
    saveBlogs,
    type CourseBlog,
    type CreateCourseBlogInput,
} from "../data/blogs";
import type { SkillCategory } from "../types";

const CATEGORIES: (SkillCategory | "All")[] = [
    "All",
    "Programming",
    "Design",
    "Music",
    "Academics",
    "Languages",
    "Productivity",
];

const PUBLISH_CATEGORIES: SkillCategory[] = [
    "Programming",
    "Design",
    "Music",
    "Academics",
    "Languages",
    "Productivity",
];

const CATEGORY_BADGE: Record<SkillCategory, string> = {
    Programming:
        "border-[#A855F7]/40 bg-[#A855F7]/12 text-[var(--violet-ink)]",
    Design: "border-[#FB7185]/45 bg-[#FB7185]/12 text-[#BE123C] dark:text-[#FB7185]",
    Music: "border-[#F4A340]/45 bg-[#F4A340]/14 text-[var(--amber-ink)]",
    Academics:
        "border-[#38BDF8]/45 bg-[#38BDF8]/12 text-[var(--status-sky)]",
    Languages:
        "border-[#34D399]/45 bg-[#34D399]/12 text-[var(--status-success)]",
    Productivity:
        "border-[#818CF8]/45 bg-[#818CF8]/12 text-[#4F46E5] dark:text-[#A5B4FC]",
};

function formatBlogDate(timestamp: number): string {
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(timestamp);
}

export function BlogsView() {
    const { state, activeMember, pushToast } = useSkillSwap();
    const [blogs, setBlogs] = useState<CourseBlog[]>(() => loadBlogs());
    const [categoryFilter, setCategoryFilter] = useState<SkillCategory | "All">(
        "All",
    );
    const [searchQuery, setSearchQuery] = useState("");
    const [readerBlogId, setReaderBlogId] = useState<string | null>(null);
    const [isComposerOpen, setIsComposerOpen] = useState(false);

    // composer form state
    const [title, setTitle] = useState("");
    const [courseTag, setCourseTag] = useState("");
    const [category, setCategory] = useState<SkillCategory>("Programming");
    const [summary, setSummary] = useState("");
    const [content, setContent] = useState("");
    const [formError, setFormError] = useState<string | null>(null);

    // keep blogs synced if Reset Demo runs or another tab updates storage
    useEffect(() => {
        function handleStorage(event: StorageEvent) {
            if (event.key === BLOGS_STORAGE_KEY || event.key === null) {
                setBlogs(loadBlogs());
            }
        }
        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, []);

    // reload blogs when state version resets back to 1 (Reset Demo)
    const [syncedVersion, setSyncedVersion] = useState(state.version ?? 1);
    const currentVersion = state.version ?? 1;
    if (currentVersion !== syncedVersion) {
        setSyncedVersion(currentVersion);
        setBlogs(loadBlogs());
    }

    // close open modals on Escape
    useEffect(() => {
        if (!readerBlogId && !isComposerOpen) {
            return;
        }
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setReaderBlogId(null);
                setIsComposerOpen(false);
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [readerBlogId, isComposerOpen]);

    const filteredBlogs = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return blogs.filter((blog) => {
            if (categoryFilter !== "All" && blog.category !== categoryFilter) {
                return false;
            }
            if (!q) {
                return true;
            }
            return (
                blog.title.toLowerCase().includes(q) ||
                blog.courseTag.toLowerCase().includes(q) ||
                blog.authorName.toLowerCase().includes(q) ||
                blog.summary.toLowerCase().includes(q)
            );
        });
    }, [blogs, categoryFilter, searchQuery]);

    const activeReaderBlog = useMemo(
        () => blogs.find((blog) => blog.id === readerBlogId) ?? null,
        [blogs, readerBlogId],
    );

    function handleToggleLike(blogId: string) {
        setBlogs((prev) => {
            const next = prev.map((blog) => {
                if (blog.id !== blogId) {
                    return blog;
                }
                const alreadyLiked = blog.likedByMemberIds.includes(
                    activeMember.id,
                );
                const nextLikedIds = alreadyLiked
                    ? blog.likedByMemberIds.filter(
                          (id) => id !== activeMember.id,
                      )
                    : [...blog.likedByMemberIds, activeMember.id];
                return {
                    ...blog,
                    likedByMemberIds: nextLikedIds,
                    likes: Math.max(0, blog.likes + (alreadyLiked ? -1 : 1)),
                };
            });
            saveBlogs(next);
            return next;
        });
    }

    function openComposer() {
        setFormError(null);
        setIsComposerOpen(true);
    }

    function handlePublishBlog(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const payload: CreateCourseBlogInput = {
            title: title.trim(),
            courseTag: courseTag.trim(),
            category,
            summary: summary.trim(),
            content: content.trim(),
        };

        if (
            !payload.title ||
            !payload.courseTag ||
            !payload.summary ||
            !payload.content
        ) {
            setFormError(
                "Please fill in title, course tag, summary, and full content before publishing.",
            );
            return;
        }

        const now = Date.now();
        const newBlog: CourseBlog = {
            id: `blog-${now}`,
            title: payload.title,
            summary: payload.summary,
            content: payload.content,
            category: payload.category,
            courseTag: payload.courseTag,
            authorId: activeMember.id,
            authorName: activeMember.name,
            readMinutes: estimateReadMinutes(payload.content),
            createdAt: now,
            likes: 0,
            likedByMemberIds: [],
        };

        const nextBlogs = [newBlog, ...blogs];
        setBlogs(nextBlogs);
        saveBlogs(nextBlogs);

        setTitle("");
        setCourseTag("");
        setCategory("Programming");
        setSummary("");
        setContent("");
        setFormError(null);
        setIsComposerOpen(false);

        pushToast({
            variant: "success",
            title: "Course Blog Published",
            message: `Published "${newBlog.title}" as ${activeMember.name}.`,
        });
    }

    return (
        <div className="space-y-8">
            {/* header + primary Write Blog CTA */}
            <section className="paper-card p-6 sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="group flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                            <NavBlogsIcon className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                                Course{" "}
                                <span className="font-editorial italic font-normal text-[#A855F7]">
                                    Blogs
                                </span>
                            </h1>
                            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                                Concise peer study notes, architecture memos,
                                and session prep guides.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={openComposer}
                        className="paper-btn inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                    >
                        <Plus className="h-4 w-4" />
                        Write Blog
                    </button>
                </div>

                {/* search + category filter pills */}
                <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {CATEGORIES.map((cat) => {
                            const isActive = categoryFilter === cat;
                            return (
                                <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setCategoryFilter(cat)}
                                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                                        isActive
                                            ? "border-[#A855F7] bg-[#A855F7] text-white"
                                            : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 text-[var(--ink-primary)] hover:border-[#A855F7]"
                                    }`}
                                >
                                    {cat}
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative w-full lg:w-72">
                        <label htmlFor="blog-search" className="sr-only">
                            Search course blogs
                        </label>
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                        <input
                            id="blog-search"
                            type="text"
                            value={searchQuery}
                            onChange={(event) =>
                                setSearchQuery(event.target.value)
                            }
                            placeholder="Search title, tag, or author..."
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 py-1.5 pr-8 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#A855F7] focus:bg-[var(--bg-surface)] focus:outline-none"
                        />
                        {searchQuery !== "" && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                aria-label="Clear blog search"
                                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {/* 2-column blog grid */}
            {filteredBlogs.length === 0 ? (
                <section className="group paper-card p-10 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                        <EmptyNotebookIcon className="h-9 w-9" />
                    </div>
                    <h2 className="mt-3 font-display text-base font-bold text-[var(--ink-primary)]">
                        No matching course blogs
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[var(--ink-muted)]">
                        Try clearing filters or publish a new note for your
                        peers.
                    </p>
                </section>
            ) : (
                <section className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
                    {filteredBlogs.map((blog) => {
                        const isLiked = blog.likedByMemberIds.includes(
                            activeMember.id,
                        );

                        return (
                            <article
                                key={blog.id}
                                className="paper-card-interactive flex h-full flex-col justify-between p-6"
                            >
                                <div>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span
                                                className={`rounded-full border px-2.5 py-0.5 tabular-nums text-[11px] font-semibold ${CATEGORY_BADGE[blog.category]}`}
                                            >
                                                {blog.category}
                                            </span>
                                            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 tabular-nums text-[11px] font-medium text-[var(--ink-muted)]">
                                                {blog.courseTag}
                                            </span>
                                        </div>
                                        <span className="inline-flex items-center gap-1 tabular-nums text-[11px] text-[var(--ink-muted)]">
                                            <Clock className="h-3 w-3" />
                                            {blog.readMinutes} min read
                                        </span>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setReaderBlogId(blog.id)}
                                        className="mt-3 block w-full cursor-pointer text-left"
                                    >
                                        <h2 className="min-h-[3.25rem] line-clamp-2 font-display text-base font-bold leading-snug text-[var(--ink-primary)] transition-colors hover:text-[#A855F7]">
                                            {blog.title}
                                        </h2>
                                        <p className="mt-1.5 min-h-[2.5rem] line-clamp-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                                            {blog.summary}
                                        </p>
                                    </button>
                                </div>

                                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                                    <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                                        <User className="h-3.5 w-3.5 text-[#FFB454]" />
                                        <span className="font-semibold text-[var(--ink-primary)]">
                                            {blog.authorName}
                                        </span>
                                        <span aria-hidden="true">&middot;</span>
                                        <span className="tabular-nums text-[11px]">
                                            {formatBlogDate(blog.createdAt)}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleToggleLike(blog.id)
                                            }
                                            aria-pressed={isLiked}
                                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 tabular-nums text-xs font-semibold transition-colors ${
                                                isLiked
                                                    ? "border-[#FFB454] bg-[#FFB454]/18 text-[var(--amber-ink)]"
                                                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                                            }`}
                                        >
                                            <Heart
                                                className={`h-3.5 w-3.5 ${
                                                    isLiked
                                                        ? "fill-[#FFB454] text-[#FFB454]"
                                                        : ""
                                                }`}
                                            />
                                            {blog.likes}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setReaderBlogId(blog.id)
                                            }
                                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#A855F7]"
                                        >
                                            <BookOpen className="h-3.5 w-3.5" />
                                            Read
                                        </button>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </section>
            )}

            {/* full article reader modal */}
            {activeReaderBlog && (
                <ModalPortal
                    onClose={() => setReaderBlogId(null)}
                    ariaLabelledBy="blog-reader-title"
                    maxWidthClass="max-w-2xl"
                    maxWidthPx={672}
                >
                        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-5 py-4 sm:px-6">
                            <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="rounded-full border border-[#A855F7]/40 bg-[#A855F7]/15 px-2.5 py-0.5 tabular-nums text-[11px] font-semibold text-[var(--violet-ink)]">
                                        {activeReaderBlog.category}
                                    </span>
                                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 tabular-nums text-[11px] text-[var(--ink-muted)]">
                                        {activeReaderBlog.courseTag}
                                    </span>
                                    <span className="tabular-nums text-[11px] text-[var(--ink-muted)]">
                                        {activeReaderBlog.readMinutes} min read
                                    </span>
                                </div>
                                <h2
                                    id="blog-reader-title"
                                    className="mt-2 font-display text-lg font-bold text-[var(--ink-primary)] sm:text-xl"
                                >
                                    {activeReaderBlog.title}
                                </h2>
                                <p className="mt-1 tabular-nums text-xs text-[var(--ink-muted)]">
                                    By {activeReaderBlog.authorName} &middot;{" "}
                                    {formatBlogDate(activeReaderBlog.createdAt)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setReaderBlogId(null)}
                                aria-label="Close reader modal"
                                className="cursor-pointer rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-[var(--ink-primary)] sm:px-6">
                            <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 p-3.5 text-xs font-medium text-[var(--ink-muted)]">
                                {activeReaderBlog.summary}
                            </p>
                            {activeReaderBlog.content
                                .split(/\n\n+/)
                                .map((paragraph, index) => (
                                    <p
                                        key={`${activeReaderBlog.id}-p-${index}`}
                                        className="whitespace-pre-line text-sm leading-relaxed text-[var(--ink-primary)]"
                                    >
                                        {paragraph}
                                    </p>
                                ))}
                        </div>

                        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5 sm:px-6">
                            <button
                                type="button"
                                onClick={() =>
                                    handleToggleLike(activeReaderBlog.id)
                                }
                                className="paper-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-1.5 tabular-nums text-xs font-semibold text-[var(--ink-primary)]"
                            >
                                <Heart
                                    className={`h-3.5 w-3.5 ${
                                        activeReaderBlog.likedByMemberIds.includes(
                                            activeMember.id,
                                        )
                                            ? "fill-[#FFB454] text-[#FFB454]"
                                            : ""
                                    }`}
                                />
                                {activeReaderBlog.likes} Appreciate
                            </button>
                            <button
                                type="button"
                                onClick={() => setReaderBlogId(null)}
                                className="paper-btn cursor-pointer rounded-xl bg-[#A855F7] px-4 py-1.5 text-xs font-bold text-white"
                            >
                                Close
                            </button>
                        </div>
                </ModalPortal>
            )}

            {/* write / publish course blog modal */}
            {isComposerOpen && (
                <ModalPortal
                    onClose={() => setIsComposerOpen(false)}
                    ariaLabelledBy="blog-composer-title"
                    maxWidthClass="max-w-xl"
                    maxWidthPx={576}
                >
                        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-5 py-4">
                            <div>
                                <h2
                                    id="blog-composer-title"
                                    className="font-display text-lg font-bold text-[var(--ink-primary)]"
                                >
                                    Publish Course Blog
                                </h2>
                                <p className="tabular-nums text-xs text-[var(--ink-muted)]">
                                    Authoring as {activeMember.name}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsComposerOpen(false)}
                                aria-label="Close publish blog modal"
                                className="cursor-pointer rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handlePublishBlog}
                            className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-5 py-4"
                        >
                            <div>
                                <label
                                    htmlFor="blog-title-input"
                                    className="block text-xs font-bold text-[var(--ink-primary)]"
                                >
                                    Title
                                </label>
                                <input
                                    id="blog-title-input"
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="e.g., Clean Async Fetch Hooks in React"
                                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#A855F7] focus:bg-[var(--bg-surface)] focus:outline-none"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="blog-category-select"
                                        className="block text-xs font-bold text-[var(--ink-primary)]"
                                    >
                                        Category
                                    </label>
                                    <select
                                        id="blog-category-select"
                                        value={category}
                                        onChange={(e) =>
                                            setCategory(
                                                e.target.value as SkillCategory,
                                            )
                                        }
                                        className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#A855F7] focus:bg-[var(--bg-surface)] focus:outline-none"
                                    >
                                        {PUBLISH_CATEGORIES.map((item) => (
                                            <option key={item} value={item}>
                                                {item}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label
                                        htmlFor="blog-tag-input"
                                        className="block text-xs font-bold text-[var(--ink-primary)]"
                                    >
                                        Course Tag
                                    </label>
                                    <input
                                        id="blog-tag-input"
                                        type="text"
                                        value={courseTag}
                                        onChange={(e) =>
                                            setCourseTag(e.target.value)
                                        }
                                        placeholder="e.g., TypeScript, Linear Algebra"
                                        className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#A855F7] focus:bg-[var(--bg-surface)] focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="blog-summary-input"
                                    className="block text-xs font-bold text-[var(--ink-primary)]"
                                >
                                    Short Summary
                                </label>
                                <input
                                    id="blog-summary-input"
                                    type="text"
                                    value={summary}
                                    onChange={(e) => setSummary(e.target.value)}
                                    placeholder="One sentence takeaway shown on cards..."
                                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#A855F7] focus:bg-[var(--bg-surface)] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="blog-content-input"
                                    className="block text-xs font-bold text-[var(--ink-primary)]"
                                >
                                    Full Content
                                </label>
                                <textarea
                                    id="blog-content-input"
                                    rows={5}
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder="Write detailed study notes, code mental models, or prep tips..."
                                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[#A855F7] focus:bg-[var(--bg-surface)] focus:outline-none"
                                />
                            </div>

                            {formError && (
                                <p
                                    role="alert"
                                    className="rounded-xl border border-[var(--status-err)]/50 bg-[var(--status-err)]/10 px-3 py-2 text-xs font-semibold text-[var(--status-err)]"
                                >
                                    {formError}
                                </p>
                            )}

                            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                                <button
                                    type="button"
                                    onClick={() => setIsComposerOpen(false)}
                                    className="paper-btn cursor-pointer rounded-xl bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="paper-btn cursor-pointer rounded-xl bg-[#A855F7] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                                >
                                    Publish Blog
                                </button>
                            </div>
                        </form>
                </ModalPortal>
            )}
        </div>
    );
}
