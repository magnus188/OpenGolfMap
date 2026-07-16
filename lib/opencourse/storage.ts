import { promises as fs } from "fs";
import path from "path";
import type { OpenCourse } from "./schema";

/**
 * Course document storage. Two backends behind one interface:
 *
 * - **Supabase** (hosted Postgres, generous free tier) when SUPABASE_URL +
 *   SUPABASE_SERVICE_ROLE_KEY are set — see README for the one-table SQL.
 * - **Filesystem** (data/courses/*.json) otherwise — zero-setup local dev.
 */

export interface CourseListItem {
  slug: string;
  name: string;
  holes: number;
  updatedAt: string;
}

interface CourseStorage {
  load(slug: string): Promise<OpenCourse | null>;
  save(course: OpenCourse): Promise<void>;
  list(): Promise<CourseListItem[]>;
}

/* ------------------------------ filesystem ------------------------------ */

const DATA_DIR = path.join(process.cwd(), "data", "courses");

function fileFor(slug: string): string {
  // Guard against path traversal from user-supplied slugs.
  const safe = slug.replace(/[^a-z0-9-]/gi, "");
  return path.join(DATA_DIR, `${safe}.opencourse.json`);
}

const fsStorage: CourseStorage = {
  async load(slug) {
    try {
      const raw = await fs.readFile(fileFor(slug), "utf8");
      return JSON.parse(raw) as OpenCourse;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
  },

  async save(course) {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(
      fileFor(course.slug),
      JSON.stringify(course, null, 2),
      "utf8"
    );
  },

  async list() {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const files = await fs.readdir(DATA_DIR);
    const items: CourseListItem[] = [];
    for (const f of files) {
      if (!f.endsWith(".opencourse.json")) continue;
      try {
        const c = JSON.parse(
          await fs.readFile(path.join(DATA_DIR, f), "utf8")
        ) as OpenCourse;
        items.push({
          slug: c.slug,
          name: c.name,
          holes: c.holes.length,
          updatedAt: c.metadata.updatedAt,
        });
      } catch {
        // Skip unreadable files.
      }
    }
    return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
};

/* ------------------------------- supabase ------------------------------- */

function makeSupabaseStorage(url: string, key: string): CourseStorage {
  // Lazy client so the dependency only loads when configured.
  let clientPromise: Promise<
    import("@supabase/supabase-js").SupabaseClient
  > | null = null;
  const client = () =>
    (clientPromise ??= import("@supabase/supabase-js").then(
      ({ createClient }) =>
        createClient(url, key, { auth: { persistSession: false } })
    ));

  return {
    async load(slug) {
      const sb = await client();
      const { data, error } = await sb
        .from("courses")
        .select("data")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw new Error(`Supabase load failed: ${error.message}`);
      return (data?.data as OpenCourse) ?? null;
    },

    async save(course) {
      const sb = await client();
      const { error } = await sb.from("courses").upsert({
        slug: course.slug,
        name: course.name,
        holes: course.holes.length,
        data: course,
        updated_at: course.metadata.updatedAt,
      });
      if (error) throw new Error(`Supabase save failed: ${error.message}`);
    },

    async list() {
      const sb = await client();
      const { data, error } = await sb
        .from("courses")
        .select("slug, name, holes, updated_at")
        .order("updated_at", { ascending: false });
      if (error) throw new Error(`Supabase list failed: ${error.message}`);
      return (data ?? []).map((row) => ({
        slug: row.slug as string,
        name: row.name as string,
        holes: (row.holes as number) ?? 0,
        updatedAt: row.updated_at as string,
      }));
    },
  };
}

/* ------------------------------- selection ------------------------------ */

const storage: CourseStorage =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? makeSupabaseStorage(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      )
    : fsStorage;

export const loadCourse = (slug: string) => storage.load(slug);
export const saveCourse = (course: OpenCourse) => storage.save(course);
export const listCourses = () => storage.list();
